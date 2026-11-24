import {
  PropsWithChildren,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import NetInfo from '@react-native-community/netinfo';
import * as Sentry from '@sentry/react-native';
import { experimental_createQueryPersister } from '@tanstack/query-persist-client-core';
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
  onlineManager,
} from '@tanstack/react-query';

import { SQLiteStorage } from 'expo-sqlite/kv-store';
import SuperJSON from 'superjson';

import { PolitoAppConfig } from '../config';
import {
  ApiContext,
  ApiContextProps,
  Credentials,
} from '../contexts/ApiContext';
import { AuthApiContext } from '../contexts/AuthApiContext';
import { useFeedbackContext } from '../contexts/FeedbackContext';
import { PolitoAppContext } from '../contexts/PolitoAppContext';
import { usePreferencesContext } from '../contexts/PreferencesContext';
import { useSplashContext } from '../contexts/SplashContext';
import {
  ErrorContext,
  ErrorPolicyDeps,
  ReportError,
  createErrorPolicy,
  toAppError,
} from '../errors';
import {
  AuthApiClient,
  AuthIdentityValidator,
  PushTokenProvider,
} from '../types/auth';
import { isEnvProduction } from '../utils/env';
import { createPolitoAppKeychainServices } from '../utils/keychain';

const DATA_MAX_AGE = 1000 * 3600 * 24 * 7;

const queryStorage = new SQLiteStorage('queryClient');

const queryPersister = experimental_createQueryPersister({
  storage: queryStorage,
  serialize: SuperJSON.stringify,
  deserialize: SuperJSON.parse,
  maxAge: DATA_MAX_AGE,
  refetchOnRestore: 'always',
});

export const clearPersistedQueryCache = () => queryStorage.clear();

type ApiProviderProps = PropsWithChildren<{
  /** App-owned identity and keychain configuration */
  config: PolitoAppConfig;
  /** Creates the generated auth client owned and configured by this app */
  createAuthClient: () => AuthApiClient;
  /** Optional app-owned push transport used to register this device */
  getPushToken?: PushTokenProvider;
  /** Optional app-owned policy for identities returned by the shared login */
  validateIdentity?: AuthIdentityValidator;
  /** Configures the app-specific API client(s) with the token and language */
  updateApiConfiguration: (params: {
    token?: string;
    language?: string;
  }) => void;
}>;

/**
 * Shared API provider: owns the react-query client, global 401/error handling
 * and connectivity feedback. App identity drives the shared keychain, SSO and
 * persistence configuration; the app only plugs in its generated API clients.
 *
 * `Prefs` is the app-specific preferences shape (e.g. `ApiProvider<AppPreferences>`),
 * mirroring `PreferencesProvider<AppPreferences>`.
 */
export const ApiProvider = <Prefs extends object = {}>({
  children,
  config,
  createAuthClient,
  getPushToken,
  validateIdentity,
  updateApiConfiguration,
}: ApiProviderProps) => {
  const { t } = useTranslation();
  const [apiContext, setApiContext] = useState<ApiContextProps>({
    isLogged: false,
    username: '',
    token: '',
    refreshContext: () => {},
  });
  const [hasResolvedInitialCredentials, setHasResolvedInitialCredentials] =
    useState(false);
  const { queue } = useFeedbackContext();
  const { language, username, updatePreference } =
    usePreferencesContext<Prefs>();
  const splashContext = useSplashContext();
  const authApiContext = useMemo(
    () => ({
      // A client keeps the middleware of the configuration it is created with:
      // create it on use, after updateApiConfiguration
      get client() {
        return createAuthClient();
      },
      getPushToken,
      validateIdentity,
    }),
    [createAuthClient, getPushToken, validateIdentity],
  );
  const keychainServices = useMemo(
    () => createPolitoAppKeychainServices(config),
    [config],
  );
  const resetCredentials = useCallback(async () => {
    await keychainServices.credentials.resetCredentials();
    await keychainServices.mfaPrivateKey.resetPrivateKeyMFA();
  }, [keychainServices]);

  // Refs keep the QueryClient and the policy stable across renders: they are
  // created once and always read the latest values
  const isLoggedRef = useRef(apiContext.isLogged);
  useEffect(() => {
    isLoggedRef.current = apiContext.isLogged;
  }, [apiContext.isLogged]);

  const policyDepsRef = useRef<ErrorPolicyDeps | null>(null);
  const [policy] = useState(() =>
    createErrorPolicy(() => policyDepsRef.current!),
  );

  const [queryClient] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (error, query) =>
            policy.handle(toAppError(error), {
              source: 'query',
              scope: query.meta?.scope ?? String(query.queryKey[0]),
              hasData: query.state.data !== undefined,
              observed: query.getObserversCount() > 0,
              silent: query.meta?.silent,
              messages: query.meta?.errorMessages,
            }),
        }),
        // Unlike defaultOptions.mutations.onError, this also runs when a
        // mutation declares its own onError
        mutationCache: new MutationCache({
          onError: (error, _variables, _context, mutation) =>
            policy.handle(toAppError(error), {
              source: 'mutation',
              scope:
                mutation.meta?.scope ?? mutation.options.mutationKey?.join('.'),
              silent: mutation.meta?.silent,
              display: mutation.meta?.display,
              messages: mutation.meta?.errorMessages,
            }),
        }),
        defaultOptions: {
          queries: {
            gcTime: DATA_MAX_AGE,
            staleTime: 300000, // 5 minutes
            networkMode: 'online',
            retry: (failureCount, error) =>
              toAppError(error).retryable &&
              failureCount < (isEnvProduction ? 2 : 1),
            refetchOnWindowFocus: isEnvProduction,
            persister: queryPersister.persisterFn,
          },
          mutations: {
            // A booking must never be sent twice: the user retries explicitly
            retry: false,
            // Offline, actions fail at once instead of waiting with a spinner
            networkMode: 'always',
          },
        },
      }),
  );

  const expireSession = useCallback(async () => {
    isLoggedRef.current = false;
    await resetCredentials();
    updatePreference('politoAuthnEnrolmentStatus', {});
    Sentry.setUser(null);
    updateApiConfiguration({ language });
    setApiContext(c => ({
      ...c,
      isLogged: false,
      username: '',
      token: '',
    }));
    await clearPersistedQueryCache();
    // Refetching without a token would only produce more 401s
    await queryClient.cancelQueries();
    queryClient.clear();
  }, [
    language,
    queryClient,
    resetCredentials,
    updateApiConfiguration,
    updatePreference,
  ]);

  policyDepsRef.current = {
    t,
    queue,
    isLogged: () => isLoggedRef.current,
    expireSession,
    showAlert: (title, message, onClose) =>
      Alert.alert(title, message, [{ text: t('common.ok'), onPress: onClose }]),
  };

  const reportError = useCallback<ReportError>(
    (error, ctx) => policy.handle(toAppError(error), { source: 'app', ...ctx }),
    [policy],
  );

  // Language change: the API client must send the new Accept-Language before
  // any refetch. Done while rendering, because queries keyed by language (e.g.
  // emergencies) start fetching in their own effects, which run before this
  // provider's effects; the keychain refresh below is async and comes later
  const configuredLanguageRef = useRef(language);
  if (configuredLanguageRef.current !== language) {
    configuredLanguageRef.current = language;
    updateApiConfiguration({
      token: apiContext.token || undefined,
      language,
    });
  }

  const previousLanguageRef = useRef(language);
  useEffect(() => {
    if (previousLanguageRef.current === language) return;
    previousLanguageRef.current = language;
    queryClient.invalidateQueries();
  }, [language, queryClient]);

  useEffect(() => {
    // Update ApiContext based on the provided token and selected language
    const refreshContext = (credentials?: Credentials) => {
      if (credentials) {
        Sentry.setUser({ username: credentials.username });
      } else {
        Sentry.setUser(null);
      }

      updateApiConfiguration({
        token: credentials?.token,
        language,
      });

      setApiContext(() => ({
        isLogged: !!credentials,
        username: credentials?.username ?? '',
        token: credentials?.token ?? '',
        refreshContext,
      }));
    };

    // Retrieve existing token from the keychain, if any
    keychainServices.credentials
      .getCredentials()
      .then(keychainCredentials => {
        let credentials: Credentials | undefined;

        if (username && keychainCredentials && keychainCredentials.password) {
          credentials = {
            username,
            token: keychainCredentials.password,
          };
        }
        refreshContext(credentials);
        setHasResolvedInitialCredentials(true);
      })
      .catch(e => {
        console.warn("Keychain couldn't be accessed!", e);
        refreshContext();
        setHasResolvedInitialCredentials(true);
      });
  }, [keychainServices, language, username, updateApiConfiguration]);

  useEffect(() => {
    // Track connectivity and surface a persistent feedback when offline
    onlineManager.setEventListener(setOnline => {
      return NetInfo.addEventListener(state => {
        const isConnected =
          state.isConnected && state.isInternetReachable !== false;
        const wasOnline = onlineManager.isOnline();
        if (wasOnline && !isConnected) {
          // Phone just went offline
          setOnline(false);
          queue.push({
            key: 'offline',
            text: t('errors.offline'),
            isError: true,
            isPersistent: true,
          });
        } else if (!wasOnline && isConnected) {
          // Phone is back online
          setOnline(true);
          queue.remove(
            item => item.key === 'offline' || item.key === 'network',
          );
        }
      });
    });
  }, [queue, t]);

  // Initialization completed, splash can be hidden
  useEffect(() => {
    if (hasResolvedInitialCredentials && !splashContext.isAppLoaded) {
      splashContext.setIsAppLoaded(true);
    }
  }, [hasResolvedInitialCredentials, splashContext]);

  return (
    <PolitoAppContext.Provider value={config}>
      <AuthApiContext.Provider value={authApiContext}>
        <ApiContext.Provider value={apiContext}>
          {splashContext.isAppLoaded && (
            <QueryClientProvider client={queryClient}>
              <ErrorContext.Provider value={reportError}>
                {children}
              </ErrorContext.Provider>
            </QueryClientProvider>
          )}
        </ApiContext.Provider>
      </AuthApiContext.Provider>
    </PolitoAppContext.Provider>
  );
};

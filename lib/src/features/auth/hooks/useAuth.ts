import { useCallback, useEffect } from 'react';

import {
  useDeviceLanguage,
  usePreferencesContext,
  useReportError,
} from '../../../core';
import { UnsupportedIdentityTypeError } from '../errors/UnsupportedIdentityTypeError';
import {
  useLogin,
  useSSOLoginInitiator,
  useVisitChpass,
} from '../queries/authHooks';

export const useAuth = (ssoKey?: string) => {
  const { loginUid } = usePreferencesContext();
  const { mutateAsync: login, isPending: isLoading } = useLogin();
  const language = useDeviceLanguage();
  const handleSSO = useSSOLoginInitiator();
  const viewChpass = useVisitChpass();
  const reportError = useReportError();

  const handleLoginError = useCallback(
    (e: unknown) => {
      if (e instanceof UnsupportedIdentityTypeError) {
        reportError(e, {
          scope: 'auth.login',
          display: 'alert',
          expected: true,
          messages: { unknown: 'loginScreen.unsupportedUserType' },
        });
        return;
      }
      console.error(e);
      reportError(e, {
        scope: 'auth.login',
        display: 'alert',
        title: 'loginScreen.authnError',
        messages: {
          unauthorized: 'loginScreen.authnErrorDescription',
          forbidden: 'loginScreen.authnErrorDescription',
          validation: 'loginScreen.authnErrorDescription',
        },
      });
    },
    [reportError],
  );

  const handleBasicLogin = useCallback(
    (username: string, password: string) =>
      login({
        username,
        password,
        preferences: { language },
        loginType: 'basic',
      }).catch(handleLoginError),
    [login, language, handleLoginError],
  );

  useEffect(() => {
    if (loginUid && ssoKey) {
      login({
        uid: loginUid,
        key: ssoKey,
        preferences: { language },
        loginType: 'sso',
      }).catch(handleLoginError);
    }
  }, [loginUid, ssoKey, login, language, handleLoginError]);

  return {
    handleBasicLogin,
    handleSSO,
    viewChpass,
    isLoading,
  };
};

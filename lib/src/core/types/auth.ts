import type { AuthApi, Identity } from '@polito/auth-api-client';

export type {
  AppInfoRequest,
  Client,
  Device,
  EnrolMfaRequest,
  Identity,
  LoginCredentialsBasic,
  LoginCredentialsSSO,
  LoginRequest,
  MfaChallenge,
  MfaStatusResponse,
  MfaStatusResponseStatusEnum,
  UpdatePreferencesRequest,
  ValidateMfaRequest,
} from '@polito/auth-api-client';

export type AuthApiClient = Pick<
  AuthApi,
  | 'appInfo'
  | 'enrolMfa'
  | 'fetchChallenge'
  | 'getMfaStatus'
  | 'login'
  | 'logout'
  | 'validateMfa'
>;

/** May reject, e.g. on devices without push support: login goes on without it */
export type PushTokenProvider = () => Promise<string | undefined>;

export type AuthIdentityValidator = (
  identity: Identity,
) => void | Promise<void>;

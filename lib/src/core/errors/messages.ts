import type { TFunction } from 'i18next';

import type { AppError } from './AppError';
import type { ErrorMeta } from './meta';

/**
 * The only place error texts come from, in this order: the message declared
 * for the backend code, the one declared for the kind, the backend message
 * (only for validation and conflict, where it is specific), then errors.<kind>.
 * A missing key falls back to errors.<kind> and errors.unknown; a raw
 * e.message never reaches the user.
 */
export const getErrorMessage = (
  error: AppError,
  t: TFunction,
  overrides?: ErrorMeta['errorMessages'],
) => {
  const fallback = [`errors.${error.kind}`, 'errors.unknown'];
  const key =
    (error.code !== undefined && overrides?.[`${error.code}`]) ||
    overrides?.[error.kind];
  if (key) return t([key, ...fallback]);
  const serverMessage = error.serverMessage;
  if (
    (error.kind === 'validation' || error.kind === 'conflict') &&
    serverMessage
  ) {
    return serverMessage;
  }
  return t(fallback);
};

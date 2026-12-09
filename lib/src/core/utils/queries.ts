import { isAppError } from '../errors/AppError';
import { SuccessResponse } from '../types/api';

/**
 * Pluck data from API response
 *
 * @param response
 */
export const pluckData = <T>(response: SuccessResponse<T>) => {
  return response.data;
};

/**
 * Ignore 404 errors
 */
export const ignoreNotFound = (e: Error): null => {
  if (isAppError(e) && e.kind === 'notFound') return null;
  throw e;
};

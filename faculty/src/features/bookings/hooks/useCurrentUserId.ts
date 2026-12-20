import { useApiContext } from '@polito/lib/core';

import { stripIdPrefix } from '../utils/userId';

/** Signed-in user's ID number, as the service's `requestedBy.id` uses it. */
export const useCurrentUserId = () => stripIdPrefix(useApiContext().username);

import { ReactElement } from 'react';

import { Sentry } from '../../core/utils/sentry';
import { AppErrorFallback } from '../components/AppErrorFallback';

/**
 * Error boundary for every screen of a navigator (`screenLayout`): a crash
 * shows "Something went wrong" with "Retry" in that screen only, and the rest
 * of the app keeps working.
 */
export const screenErrorLayout = ({ children }: { children: ReactElement }) => (
  <Sentry.ErrorBoundary
    fallback={({ resetError }) => <AppErrorFallback resetError={resetError} />}
  >
    {children}
  </Sentry.ErrorBoundary>
);

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import {
  faLock,
  faSignsPost,
  faTriangleExclamation,
  faWifi,
} from '@fortawesome/free-solid-svg-icons';

import {
  getErrorMessage,
  markShownInScreen,
  toAppError,
} from '../../core/errors';
import type { ErrorMeta } from '../../core/errors';
import { Col } from './Col';
import { CtaButton } from './CtaButton';
import { EmptyState } from './EmptyState';

type Props = {
  error: unknown;
  /** Shows "Retry" when the error may go away by trying again */
  onRetry?: () => void;
  messages?: ErrorMeta['errorMessages'];
};

export const ErrorState = ({ error, onRetry, messages }: Props) => {
  const { t } = useTranslation();
  const appError = toAppError(error);
  useEffect(() => {
    markShownInScreen(appError);
  }, [appError]);
  const icon =
    appError.kind === 'network' || appError.kind === 'timeout'
      ? faWifi
      : appError.kind === 'forbidden' || appError.kind === 'unauthorized'
        ? faLock
        : appError.kind === 'notFound'
          ? faSignsPost
          : faTriangleExclamation;

  return (
    <Col align="center">
      <EmptyState
        icon={icon}
        message={
          // Nothing the user can do about it: say so plainly, the button is the way out
          appError.kind === 'server' || appError.kind === 'unknown'
            ? t('errors.screenGeneric')
            : getErrorMessage(appError, t, messages)
        }
      />
      {onRetry && (appError.retryable || appError.kind === 'unknown') && (
        <CtaButton
          absolute={false}
          variant="outlined"
          title={t('common.retry')}
          action={onRetry}
        />
      )}
    </Col>
  );
};

/** Offline and nothing saved to show */
export const OfflineState = () => {
  const { t } = useTranslation();
  return <EmptyState icon={faWifi} message={t('errors.offline')} />;
};

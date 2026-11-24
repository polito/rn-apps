import {
  PropsWithChildren,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';

import { FeedbackContext } from '../../core/contexts/FeedbackContext';
import { createFeedbackQueue } from '../../core/feedback/feedbackQueue';
import { Feedback } from '../../core/types/Feedback';
import { Snackbar } from '../../ui/components/Snackbar';

export const FeedbackProvider = ({ children }: PropsWithChildren) => {
  const [queue] = useState(() => createFeedbackQueue());
  const current = useSyncExternalStore(queue.subscribe, queue.current);

  const value = useMemo(
    () => ({
      queue,
      feedback: current,
      isFeedbackVisible: current !== null,
      // The newest message replaces a persistent one shown through
      // setFeedback, a known id updates it in place
      setFeedback: (f: Feedback | null) => {
        if (f) {
          const key = f.id ?? f.text;
          queue.remove(item => !!item.replaceable && item.key !== key);
          queue.push({ key, replaceable: f.isPersistent, ...f });
          return;
        }
        const shown = queue.current();
        if (shown) queue.dismiss(shown.key);
      },
    }),
    [queue, current],
  );

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {current && (
        <Snackbar
          // A new key mounts a new Snackbar: animation and timer restart
          key={current.key}
          text={current.text}
          isError={current.isError}
          isPersistent={current.isPersistent}
          action={current.action}
          visible
          onDismiss={() => queue.dismiss(current.key)}
        />
      )}
    </FeedbackContext.Provider>
  );
};

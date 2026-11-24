import { createContext, useContext } from 'react';

import type { FeedbackQueue } from '../feedback/feedbackQueue';
import { Feedback } from '../types/Feedback';

type FeedbackContextProps = {
  feedback: Feedback | null;
  /** Queues a message; null closes the one currently shown */
  setFeedback: (f: Feedback | null) => void;
  isFeedbackVisible: boolean;
  /** The queue behind the snackbar, for keyed and background messages */
  queue: FeedbackQueue;
};

export const FeedbackContext = createContext<FeedbackContextProps | undefined>(
  undefined,
);

export const useFeedbackContext = () => {
  const feedbackContext = useContext(FeedbackContext);
  if (!feedbackContext)
    throw new Error(
      'No FeedbackContext.Provider found when calling useFeedbackContext.',
    );
  return feedbackContext;
};

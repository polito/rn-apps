import type { Feedback } from '../types/Feedback';

export type QueuedFeedback = Feedback & {
  /** Same key = same message: it is never shown twice at the same time */
  key: string;
  /** Message the user did not cause (e.g. failed refetch): after closing, it stays quiet for a while */
  background?: boolean;
  /** Empties the queue and goes first, e.g. session expired */
  urgent?: boolean;
  /** Persistent message that the next setFeedback replaces (e.g. download progress) */
  replaceable?: boolean;
};

/**
 * Single queue for everything shown in the snackbar, errors and confirmations:
 * one message at a time, no duplicates, no background message repeated at
 * every refetch. A plain store outside React, so the QueryClient callbacks
 * can push into it without depending on renders.
 */
export const createFeedbackQueue = ({
  cooldownMs = 30_000,
  maxWaiting = 3,
} = {}) => {
  let items: QueuedFeedback[] = [];
  const closedAt = new Map<string, number>();
  const listeners = new Set<() => void>();
  const commit = (next: QueuedFeedback[]) => {
    items = next;
    listeners.forEach(listener => listener());
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** The message to show: temporary messages go before persistent ones */
    current: (): QueuedFeedback | null =>
      items.find(item => !item.isPersistent) ?? items[0] ?? null,
    push(item: QueuedFeedback) {
      if (items.some(i => i.key === item.key)) {
        commit(items.map(i => (i.key === item.key ? { ...i, ...item } : i)));
        return;
      }
      const recentlyClosed =
        Date.now() - (closedAt.get(item.key) ?? 0) < cooldownMs;
      if (item.background && recentlyClosed) return;
      if (item.urgent) return commit([item]);
      if (items.length > maxWaiting) return;
      commit([...items, item]);
    },
    /** Closed by the user or expired: background messages start their pause */
    dismiss(key: string) {
      closedAt.set(key, Date.now());
      commit(items.filter(i => i.key !== key));
    },
    remove(match: (item: QueuedFeedback) => boolean) {
      commit(items.filter(item => !match(item)));
    },
    clear: () => commit([]),
  };
};

export type FeedbackQueue = ReturnType<typeof createFeedbackQueue>;

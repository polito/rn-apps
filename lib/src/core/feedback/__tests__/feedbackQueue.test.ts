import { createFeedbackQueue } from '../feedbackQueue';

describe('feedbackQueue', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(0);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows one message per key and updates it in place', () => {
    const queue = createFeedbackQueue();
    queue.push({ key: 'download', text: '1/3', isPersistent: true });
    queue.push({ key: 'download', text: '2/3', isPersistent: true });

    expect(queue.current()).toMatchObject({ key: 'download', text: '2/3' });
    queue.dismiss('download');
    expect(queue.current()).toBeNull();
  });

  it('keeps background notices quiet for 30 s after they are closed', () => {
    const queue = createFeedbackQueue();
    const stale = { key: 'stale-data', text: 'stale', background: true };

    queue.push(stale);
    queue.dismiss('stale-data');
    queue.push(stale);
    expect(queue.current()).toBeNull();

    jest.setSystemTime(30_001);
    queue.push(stale);
    expect(queue.current()?.key).toBe('stale-data');
  });

  it('always shows again the error of a retried user action', () => {
    const queue = createFeedbackQueue();
    const failed = { key: 'tickets.create:server', text: 'failed' };

    queue.push(failed);
    queue.dismiss(failed.key);
    queue.push(failed);
    expect(queue.current()?.key).toBe(failed.key);
  });

  it('shows temporary messages before persistent ones, which then come back', () => {
    const queue = createFeedbackQueue();
    queue.push({ key: 'offline', text: 'offline', isPersistent: true });
    queue.push({ key: 'copied', text: 'copied' });

    expect(queue.current()?.key).toBe('copied');
    queue.dismiss('copied');
    expect(queue.current()?.key).toBe('offline');
  });

  it('puts urgent messages first and drops the rest', () => {
    const queue = createFeedbackQueue();
    queue.push({ key: 'a', text: 'a' });
    queue.push({ key: 'b', text: 'b' });
    queue.push({ key: 'session-expired', text: 'expired', urgent: true });

    expect(queue.current()?.key).toBe('session-expired');
    queue.dismiss('session-expired');
    expect(queue.current()).toBeNull();
  });

  it('keeps at most 3 messages waiting behind the visible one', () => {
    const queue = createFeedbackQueue();
    ['1', '2', '3', '4', '5'].forEach(key => queue.push({ key, text: key }));

    const shown: string[] = [];
    for (let item = queue.current(); item; item = queue.current()) {
      shown.push(item.key);
      queue.dismiss(item.key);
    }
    expect(shown).toEqual(['1', '2', '3', '4']);
  });

  it('notifies subscribers on every change', () => {
    const queue = createFeedbackQueue();
    const listener = jest.fn();
    const unsubscribe = queue.subscribe(listener);

    queue.push({ key: 'a', text: 'a' });
    queue.remove(item => item.key === 'a');
    unsubscribe();
    queue.push({ key: 'b', text: 'b' });

    expect(listener).toHaveBeenCalledTimes(2);
  });
});

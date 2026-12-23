import { APP_TIMEZONE, dateFormatter } from '@polito/lib/core';

import { DateTime } from 'luxon';

/** Dates and times on the booking form are always read in Rome time. */
export const inAppZone = (date: Date) =>
  DateTime.fromJSDate(date, { zone: APP_TIMEZONE });

/** Today at the given Rome time. */
export const buildTime = (hour: number, minute: number) =>
  DateTime.now()
    .setZone(APP_TIMEZONE)
    .set({ hour, minute, second: 0, millisecond: 0 })
    .toJSDate();

/** Time of day for the form fields, e.g. 11:30. */
export const formatTime = dateFormatter('HH:mm');

/** Time of day as the recurrence API takes it, e.g. 11:30:00. */
export const formatApiTime = dateFormatter('HH:mm:ss');

/** Short date for the date fields, e.g. 15/12/26. */
export const formatShortDate = (date: Date) =>
  inAppZone(date).toFormat('dd/MM/yy');

/** Calendar day as the recurrence API takes it, e.g. 2026-12-15. */
export const formatApiDate = (date: Date) => inAppZone(date).toISODate()!;

/** A day plus a time of day, read in Europe/Rome and sent as UTC. */
export const toUtcDateTime = (day: Date, time: Date) =>
  DateTime.fromISO(`${formatApiDate(day)}T${formatApiTime(time)}`, {
    zone: APP_TIMEZONE,
  })
    .toUTC()
    .toISO()!;

/** Keeps the end after the start: otherwise 30 minutes after the start. */
export const ensureEndAfterStart = (start: Date, end: Date) => {
  if (end.getTime() > start.getTime()) {
    return end;
  }
  return DateTime.fromJSDate(start).plus({ minutes: 30 }).toJSDate();
};

/**
 * Days from `from` to `to` (both included) that fall on one of `weekdays`
 * (Luxon numbering: Mon=1 … Sun=7).
 */
export const countWeekdays = (from: Date, to: Date, weekdays: number[]) => {
  const last = inAppZone(to).startOf('day');
  let day = inAppZone(from).startOf('day');
  let count = 0;
  while (day <= last) {
    if (weekdays.includes(day.weekday)) count++;
    day = day.plus({ days: 1 });
  }
  return count;
};

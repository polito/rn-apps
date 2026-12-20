import { DateTime } from 'luxon';

/** Selectable days are Mon–Fri — Luxon weekday: Mon=1 … Fri=5. */
export const isSelectableDay = (day: DateTime) =>
  day.weekday >= 1 && day.weekday <= 5;

/** Moves a weekend day to the following Monday. */
export const toSelectableDay = (day: DateTime) =>
  isSelectableDay(day) ? day : day.plus({ days: 8 - day.weekday });

export const toMonday = (day: DateTime) => day.minus({ days: day.weekday - 1 });

/** Day timeline layout: visible hours, row heights and card positions. */

export const HOUR_HEIGHT = 64;
export const EVENT_LEFT = 48;
export const EVENT_COLUMN_GAP = 4;
/** Cards shorter than this (under 1h30) use smaller text to fit more. */
export const COMPACT_EVENT_HEIGHT = 1.5 * HOUR_HEIGHT;
/** Cards shorter than this (under 45 min) only fit the type and time. */
export const MINIMAL_EVENT_HEIGHT = 0.75 * HOUR_HEIGHT;

const START_HOUR = 8;
const START_MINUTE = 30;
const END_HOUR = 19;
const END_MINUTE = 0;

export const toMinutes = (hour: number, minute: number) => hour * 60 + minute;

const START_MINUTES = toMinutes(START_HOUR, START_MINUTE);
const END_MINUTES = toMinutes(END_HOUR, END_MINUTE);

export const TIMELINE_HEIGHT =
  ((END_MINUTES - START_MINUTES) / 60) * HOUR_HEIGHT;

const pad = (value: number) => value.toString().padStart(2, '0');

/** HH:mm, e.g. 08:30. */
export const formatTime = (hour: number, minute: number) =>
  `${pad(hour)}:${pad(minute)}`;

export type HourMarker = { hour: number; minute: number };

export const HOUR_MARKERS: HourMarker[] = [
  { hour: START_HOUR, minute: START_MINUTE },
  ...Array.from({ length: END_HOUR - START_HOUR }, (_, index) => ({
    hour: START_HOUR + 1 + index,
    minute: 0,
  })),
];

export const isStartMarker = (marker: HourMarker) =>
  marker.hour === START_HOUR && marker.minute === START_MINUTE;

/** Hour slots between markers (first is half-hour: 08:30–09:00). */
export const HOUR_SLOTS = HOUR_MARKERS.slice(0, -1).map((marker, index) => {
  const next = HOUR_MARKERS[index + 1];
  const durationMinutes =
    toMinutes(next.hour, next.minute) - toMinutes(marker.hour, marker.minute);
  return {
    key: `${marker.hour}:${marker.minute}`,
    height: (durationMinutes / 60) * HOUR_HEIGHT,
  };
});

/** Distance from the top of the timeline for a time of day, in minutes. */
export const topForMinutes = (minutes: number) =>
  ((minutes - START_MINUTES) / 60) * HOUR_HEIGHT;

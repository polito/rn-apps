import { APP_TIMEZONE } from '@polito/lib/core';
import { EventTagColors, EventTags, Theme } from '@polito/lib/ui';

import { DateTime } from 'luxon';

import { Slot } from '../types/interdepartmentalSpaces';

export type TimelineEvent = {
  id: string;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  category: string;
  person: string;
  description: string;
  seats?: number;
  borderColor: string;
  backgroundColor: string;
  personColor: string;
  /** The user may open, edit and delete this event. */
  canManage?: boolean;
  isLesson?: boolean;
};

type TimelineOptions = {
  canManage?: (slot: Slot) => boolean;
  typeLabels?: Record<string, string>;
};

/** Event times are shown in Rome time, like the rest of the app. */
const toAppTime = (isoDateTime: string) =>
  DateTime.fromISO(isoDateTime, { zone: APP_TIMEZONE });

type EventColors = Pick<
  TimelineEvent,
  'borderColor' | 'backgroundColor' | 'personColor'
>;

type TimelineTheme = Pick<Theme, 'colors' | 'eventTags'>;

const tagColors = ({
  background,
  foreground,
}: EventTagColors): EventColors => ({
  borderColor: foreground,
  backgroundColor: background,
  personColor: foreground,
});

/** Keyed by lowercased type id or label (Italian names and English ids). */
const EVENT_TYPE_TAGS: Record<string, keyof EventTags> = {
  colloquium: 'green',
  colloquio: 'green',
  consulenza: 'violet',
  consultation: 'violet',
  convegno: 'lime',
  conference: 'lime',
  concorso: 'indigo',
  exam: 'indigo',
  'altri eventi didattici': 'orange',
  other: 'orange',
  'corso di formazione': 'slate',
  training: 'slate',
  meeting: 'navy',
  riunione: 'navy',
  manutenzione: 'rose',
  maintenance: 'rose',
  'consiglio di dipartimento': 'mango',
  congresso: 'cyan',
  congress: 'cyan',
  seminario: 'emerald',
  seminar: 'emerald',
  'gruppi di studio': 'pink',
  'study group': 'pink',
  'lezioni master': 'teal',
  'corsi esterni': 'yellow',
};

const DEFAULT_EVENT_TAG: keyof EventTags = 'mango';

const getLessonColors = ({
  colors,
  eventTags,
}: TimelineTheme): EventColors => ({
  borderColor: eventTags.slate.foreground,
  backgroundColor: colors.white,
  personColor: eventTags.slate.foreground,
});

const getEventTypeColors = (
  { eventTags }: TimelineTheme,
  typeId: string,
  label?: string,
): EventColors =>
  tagColors(
    eventTags[
      EVENT_TYPE_TAGS[typeId.trim().toLowerCase()] ??
        (label ? EVENT_TYPE_TAGS[label.trim().toLowerCase()] : undefined) ??
        DEFAULT_EVENT_TAG
    ],
  );

const slotToTimelineEvent = (
  slot: Slot,
  theme: TimelineTheme,
  options: TimelineOptions,
): TimelineEvent => {
  const start = toAppTime(slot.startAt);
  const end = toAppTime(slot.endAt);
  const canManage = options.canManage?.(slot) ?? false;
  const isLesson = !canManage && slot.isTeachingEvent;
  const label = options.typeLabels?.[slot.type] ?? slot.typeLabel;
  const category = label.charAt(0).toUpperCase() + label.slice(1).toLowerCase();

  return {
    id: slot.id,
    startHour: start.hour,
    startMinute: start.minute,
    endHour: end.hour,
    endMinute: end.minute,
    category,
    person: slot.personName,
    description: slot.description,
    seats: slot.seatsToAllocate,
    canManage,
    isLesson,
    ...(isLesson
      ? getLessonColors(theme)
      : getEventTypeColors(theme, slot.type, label)),
  };
};

export const slotsToTimelineEvents = (
  slots: Slot[],
  selectedDate: DateTime,
  theme: TimelineTheme,
  options: TimelineOptions = {},
): TimelineEvent[] =>
  slots
    .filter(slot => toAppTime(slot.startAt).hasSame(selectedDate, 'day'))
    .map(slot => slotToTimelineEvent(slot, theme, options));

type TimelineEventColumn = { column: number; columns: number };

const eventStart = (event: TimelineEvent) =>
  event.startHour * 60 + event.startMinute;
const eventEnd = (event: TimelineEvent) => event.endHour * 60 + event.endMinute;

/**
 * Assigns side-by-side columns to overlapping events.
 * Events that overlap (directly or through a chain) share a group, and every
 * event in a group gets the same column count so the cards line up.
 */
export const layoutTimelineEventColumns = (
  events: TimelineEvent[],
): Map<string, TimelineEventColumn> => {
  const result = new Map<string, TimelineEventColumn>();
  const sorted = [...events].sort(
    (a, b) => eventStart(a) - eventStart(b) || eventEnd(b) - eventEnd(a),
  );

  let group: { event: TimelineEvent; column: number }[] = [];
  let columnEnds: number[] = [];
  let groupEnd = -Infinity;

  const flush = () => {
    group.forEach(({ event, column }) =>
      result.set(event.id, { column, columns: columnEnds.length }),
    );
    group = [];
    columnEnds = [];
  };

  sorted.forEach(event => {
    const start = eventStart(event);
    if (start >= groupEnd) {
      flush();
      groupEnd = -Infinity;
    }

    let column = columnEnds.findIndex(end => end <= start);
    if (column < 0) {
      column = columnEnds.length;
      columnEnds.push(0);
    }
    columnEnds[column] = eventEnd(event);
    group.push({ event, column });
    groupEnd = Math.max(groupEnd, eventEnd(event));
  });
  flush();

  return result;
};

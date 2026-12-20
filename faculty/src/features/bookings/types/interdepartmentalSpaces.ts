/**
 * Departmental spaces booking, from the faculty OpenAPI spec:
 * https://github.com/polito/api-spec
 *
 * Calls go through the generated `@polito/faculty-api-client`; the `Api*`
 * types here only cover the calendar events response, which is still read
 * by hand (see `getSpaceEvents`). The others are what the screens use.
 */
import {
  DayOfWeek as ApiDayOfWeek,
  DepartmentalSpacePermissionLevelEnum,
  UpdateSpaceRecurrenceRequest,
} from '@polito/faculty-api-client';

export type DayOfWeek =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

/**
 * Per-space permission level returned by the service:
 * 1 = view calendar, 2 = manage own requested events, 3 = manage all events.
 */
export type SpacePermissionLevel = DepartmentalSpacePermissionLevelEnum;

/** 0 = Sunday … 6 = Saturday. */
export type RecurrenceDay = ApiDayOfWeek;

// ---------------------------------------------------------------------------
// Wire format
// ---------------------------------------------------------------------------

export interface ApiDataResponse<T> {
  data: T;
}

export interface ApiSpaceRef {
  id: string;
  name: string;
  description: string;
}

export interface ApiEventType {
  id: number;
  label: string;
}

interface ApiSpaceEventBase {
  id: number;
  isCreatedByDepartment: boolean;
  isPubliclyVisible: boolean;
  space: ApiSpaceRef;
  placeId: string;
  seatsOccupied: number;
  type: ApiEventType;
  note: string;
  recurrenceId: number | null;
  /** UTC date-time. */
  startsAt: string;
  /** UTC date-time. */
  endsAt: string;
}

export interface ApiDepartmentEvent extends ApiSpaceEventBase {
  isTeachingEvent: false;
  details: {
    description: string;
    requestedBy: { id: string; name: string };
    bookedBy: { id: string };
  };
}

export interface ApiTeachingEvent extends ApiSpaceEventBase {
  isTeachingEvent: true;
  details: {
    courseName: string;
    moduleName: string;
    teacherName: string;
    classroomTeacherName: string;
    courseShortcode: string;
  };
}

export type ApiSpaceEvent = ApiDepartmentEvent | ApiTeachingEvent;

interface SpaceEventFields {
  /** Requester's ID number (matricola) without the user-type prefix. */
  requestedById: string;
  typeId: number;
  eventDescription: string;
  notes: string;
  isPubliclyVisible: boolean;
}

/** Body of POST /events and PATCH /events/{eventId}. */
export interface SpaceEventRequest extends SpaceEventFields {
  spaceId: string;
  /** UTC date-time. */
  startsAt: string;
  /** UTC date-time. */
  endsAt: string;
  seatsToAllocate: number;
}

/** Body of POST /recurrences. */
export interface CreateRecurrenceRequest extends SpaceEventFields {
  spaceId: string;
  /** yyyy-MM-dd. */
  fromDate: string;
  /** yyyy-MM-dd. */
  toDate: string;
  /** Local time in Europe/Rome (HH:mm:ss), kept across DST changes. */
  startsAt: string;
  /** Local time in Europe/Rome (HH:mm:ss), kept across DST changes. */
  endsAt: string;
  seatsToAllocate: number;
  recurrenceDays: RecurrenceDay[];
}

/**
 * Body of PATCH /recurrences/{recurrenceId}: dates, recurrence days, times,
 * space and seats cannot be changed for a series.
 */
export type UpdateRecurrenceRequest = UpdateSpaceRecurrenceRequest;

export interface CreateRecurrenceResponse {
  id: number;
  /** Dates (yyyy-MM-dd) where no occurrence could be created. */
  failed_dates: string[];
}

// ---------------------------------------------------------------------------
// App model
// ---------------------------------------------------------------------------

/** Person the event is booked for; may differ from who entered it. */
export interface Requester {
  /** University ID number (matricola) without the user-type prefix. */
  id: string;
  /** Full name. */
  name: string;
}

export interface Slot {
  id: string;
  /** UTC date-time. */
  startAt: string;
  /** UTC date-time. */
  endAt: string;
  isTeachingEvent: boolean;
  /** Missing for teaching events. */
  requestedBy?: Requester;
  /** Name shown on the card: requester, or teacher for lessons. */
  personName: string;
  /** Only events created through departmental space booking can be edited. */
  isCreatedByDepartment: boolean;
  isPubliclyVisible: boolean;
  /** Set when the event is an occurrence of a recurring series. */
  recurrenceId?: string;
  description: string;
  /** Event type id, as a string. */
  type: string;
  typeLabel: string;
  note: string;
  seatsToAllocate?: number;
}

export interface InterdepartmentalSpaceRoom {
  id: string;
  name: string;
  description: string;
  numSeats: number;
  type: string;
  placeId: string;
  permissionLevel: SpacePermissionLevel;
  /** Site name, e.g. Sede Centrale. */
  location: string;
  /** City name, e.g. Torino. */
  site: string;
}

export interface InterdepartmentalSpaceFilter {
  /** City names. */
  sites: string[];
  /** Site names. */
  locations: string[];
  rooms: InterdepartmentalSpaceRoom[];
}

export interface InterdepartmentalSpace extends InterdepartmentalSpaceRoom {
  slotsOccupied: Slot[];
}

export interface InterdepartmentalSpaceType {
  /** Event type id, as a string. */
  id: string;
  name: string;
}

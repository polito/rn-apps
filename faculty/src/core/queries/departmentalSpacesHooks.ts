import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import {
  DepartmentalSpaceCity,
  DepartmentalSpacesApi,
  Middleware,
} from '@polito/faculty-api-client';
import {
  pluckData,
  setTimeoutAccessibilityInfoHelper,
  toOASTruncable,
} from '@polito/lib/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { DateTime } from 'luxon';

import {
  ApiDataResponse,
  ApiSpaceEvent,
  CreateRecurrenceRequest,
  CreateRecurrenceResponse,
  InterdepartmentalSpace,
  InterdepartmentalSpaceFilter,
  InterdepartmentalSpaceRoom,
  InterdepartmentalSpaceType,
  RecurrenceDay,
  Slot,
  SpaceEventRequest,
  UpdateRecurrenceRequest,
} from '../../features/bookings/types/interdepartmentalSpaces';

export const INTERDEPARTMENTAL_SPACES_QUERY_KEY = [
  'bookings',
  'interdepartmental-spaces',
];

export const INTERDEPARTMENTAL_SPACE_TYPES_QUERY_KEY = [
  'bookings',
  'interdepartmental-space-types',
];

export const interdepartmentalSpaceQueryKey = (spaceId: string) => [
  'bookings',
  'interdepartmental-space',
  spaceId,
];

/** Calendar window loaded for a space; covers the timeline's day range. */
const EVENTS_DAYS_BEFORE = 21;
const EVENTS_DAYS_AFTER = 45;

const useDepartmentalSpacesClient = (): DepartmentalSpacesApi => {
  return new DepartmentalSpacesApi();
};

/** Luxon weekday (1 = Monday … 7 = Sunday) to API day (0 = Sunday). */
export const toRecurrenceDay = (weekday: number) =>
  (weekday % 7) as RecurrenceDay;

/**
 * Back to yyyy-MM-dd. The client types `failed_dates` as Date[] but does not
 * convert them, so at runtime they are still yyyy-MM-dd strings.
 */
const fromApiDate = (date: Date | string) =>
  typeof date === 'string'
    ? date.slice(0, 10)
    : date.toISOString().slice(0, 10);

const toFilter = (
  cities: DepartmentalSpaceCity[],
): InterdepartmentalSpaceFilter => {
  const rooms: InterdepartmentalSpaceRoom[] = cities.flatMap(city =>
    city.sites.flatMap(site =>
      site.spaces.map(space => ({
        id: space.id,
        name: space.name,
        description: space.description,
        numSeats: space.numSeats,
        type: space.type.label,
        placeId: space.placeId,
        permissionLevel: space.permissionLevel,
        location: site.name,
        site: city.name,
      })),
    ),
  );

  return {
    sites: cities.map(city => city.name),
    locations: [
      ...new Set(cities.flatMap(city => city.sites.map(site => site.name))),
    ],
    rooms,
  };
};

const toSlot = (event: ApiSpaceEvent): Slot => {
  const common = {
    id: String(event.id),
    startAt: event.startsAt,
    endAt: event.endsAt,
    isTeachingEvent: event.isTeachingEvent,
    isCreatedByDepartment: event.isCreatedByDepartment,
    isPubliclyVisible: event.isPubliclyVisible,
    recurrenceId:
      event.recurrenceId != null ? String(event.recurrenceId) : undefined,
    type: String(event.type.id),
    typeLabel: event.type.label,
    note: event.note,
    seatsToAllocate: event.seatsOccupied,
  };

  if (event.isTeachingEvent) {
    return {
      ...common,
      personName:
        event.details.classroomTeacherName || event.details.teacherName,
      description: event.details.courseName,
    };
  }

  return {
    ...common,
    requestedBy: event.details.requestedBy,
    personName: event.details.requestedBy.name,
    description: event.details.description,
  };
};

/**
 * The spec puts the GET /events parameters in a request body, which React
 * Native's fetch refuses to send for a GET: move them to the query string.
 */
const moveGetBodyToQuery: Middleware['pre'] = async ({ url, init }) => {
  if (init.method !== 'GET' || typeof init.body !== 'string') return;
  const { body, headers, ...rest } = init;
  // No body is sent any more, so it has no content type either.
  const otherHeaders = Object.fromEntries(
    Object.entries((headers ?? {}) as Record<string, string>).filter(
      ([name]) => name.toLowerCase() !== 'content-type',
    ),
  );
  const query = new URLSearchParams(JSON.parse(body));
  return {
    url: `${url}?${query.toString()}`,
    init: { ...rest, headers: otherHeaders },
  };
};

/**
 * GET /bookings/departmental-spaces/events through the generated client.
 * Its parser is skipped: it tells lessons from department events by key
 * presence only, and both have the same keys, so lessons would lose their
 * details. The raw JSON is read instead.
 */
const getSpaceEvents = async (
  client: DepartmentalSpacesApi,
  spaceId: string,
  fromDate: DateTime,
  toDate: DateTime,
): Promise<Slot[]> => {
  const response = await client
    .withPreMiddleware(moveGetBodyToQuery)
    .getDepartmentalSpaceEventsRaw({
      departmentalSpaceCalendarRequest: {
        spaceId,
        fromDate: toOASTruncable(fromDate),
        toDate: toOASTruncable(toDate),
      },
    });
  const { data } = (await response.raw.json()) as ApiDataResponse<
    ApiSpaceEvent[]
  >;
  return data.map(toSlot);
};

export const useGetInterdepartmentalSpaces = () => {
  const spacesClient = useDepartmentalSpacesClient();

  return useQuery({
    queryKey: INTERDEPARTMENTAL_SPACES_QUERY_KEY,
    queryFn: () =>
      spacesClient.getDepartmentalSpaces().then(pluckData).then(toFilter),
    staleTime: Infinity,
  });
};

export const useGetInterdepartmentalSpaceTypes = () => {
  const spacesClient = useDepartmentalSpacesClient();

  return useQuery({
    queryKey: INTERDEPARTMENTAL_SPACE_TYPES_QUERY_KEY,
    queryFn: () =>
      spacesClient
        .getDepartmentalSpaceEventTypes()
        .then(pluckData)
        .then(types =>
          types.map(
            (type): InterdepartmentalSpaceType => ({
              id: String(type.id),
              name: type.label,
            }),
          ),
        ),
    staleTime: Infinity,
  });
};

/** A space (from the space list) with its events around today. */
export const useGetInterdepartmentalSpace = (spaceId?: string) => {
  const spacesClient = useDepartmentalSpacesClient();
  const spacesQuery = useGetInterdepartmentalSpaces();

  const eventsQuery = useQuery({
    queryKey: interdepartmentalSpaceQueryKey(spaceId ?? ''),
    queryFn: () => {
      const today = DateTime.now().startOf('day');
      return getSpaceEvents(
        spacesClient,
        spaceId!,
        today.minus({ days: EVENTS_DAYS_BEFORE }),
        today.plus({ days: EVENTS_DAYS_AFTER }),
      );
    },
    enabled: !!spaceId,
  });

  const room = spacesQuery.data?.rooms.find(item => item.id === spaceId);
  const data = useMemo<InterdepartmentalSpace | undefined>(
    () =>
      room && eventsQuery.data
        ? { ...room, slotsOccupied: eventsQuery.data }
        : undefined,
    [room, eventsQuery.data],
  );

  return {
    data,
    isLoading: spacesQuery.isLoading || eventsQuery.isLoading,
    /** Both underlying queries, e.g. for RefreshControl. */
    queries: [spacesQuery, eventsQuery],
  };
};

const toCreateSpaceEventRequest = (request: SpaceEventRequest) => ({
  ...request,
  startsAt: new Date(request.startsAt),
  endsAt: new Date(request.endsAt),
});

/** POST /bookings/departmental-spaces/events */
export const useCreateSpaceEvent = (spaceId: string) => {
  const spacesClient = useDepartmentalSpacesClient();
  const client = useQueryClient();

  return useMutation({
    mutationFn: (request: SpaceEventRequest) =>
      spacesClient
        .createSpaceEvent({
          createSpaceEventRequest: toCreateSpaceEventRequest(request),
        })
        .then(pluckData),
    onSuccess() {
      return client.invalidateQueries({
        queryKey: interdepartmentalSpaceQueryKey(spaceId),
      });
    },
  });
};

/** PATCH /bookings/departmental-spaces/events/{eventId} */
export const useUpdateSpaceEvent = (spaceId: string) => {
  const spacesClient = useDepartmentalSpacesClient();
  const client = useQueryClient();

  return useMutation({
    mutationFn: ({
      eventId,
      request,
    }: {
      eventId: string;
      request: SpaceEventRequest;
    }) =>
      spacesClient
        .updateSpaceEvent({
          eventId: Number(eventId),
          createSpaceEventRequest: toCreateSpaceEventRequest(request),
        })
        .then(pluckData),
    onSuccess() {
      return client.invalidateQueries({
        queryKey: interdepartmentalSpaceQueryKey(spaceId),
      });
    },
  });
};

/** DELETE /bookings/departmental-spaces/events/{eventId} */
export const useDeleteSpaceEvent = (spaceId: string) => {
  const spacesClient = useDepartmentalSpacesClient();
  const client = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (eventId: string) =>
      spacesClient.deleteSpaceEvent({ eventId: Number(eventId) }),
    onSuccess() {
      setTimeoutAccessibilityInfoHelper(
        t('bookingScreen.cancelFeedback'),
        1200,
      );
      return client.invalidateQueries({
        queryKey: interdepartmentalSpaceQueryKey(spaceId),
      });
    },
  });
};

/** POST /bookings/departmental-spaces/recurrences */
export const useCreateSpaceRecurrence = (spaceId: string) => {
  const spacesClient = useDepartmentalSpacesClient();
  const client = useQueryClient();

  return useMutation({
    mutationFn: (request: CreateRecurrenceRequest) =>
      spacesClient
        .createSpaceRecurrence({
          createSpaceRecurrenceRequest: {
            ...request,
            fromDate: toOASTruncable(DateTime.fromISO(request.fromDate)),
            toDate: toOASTruncable(DateTime.fromISO(request.toDate)),
            recurrenceDays: request.recurrenceDays,
          },
        })
        .then(pluckData)
        .then(
          (data): CreateRecurrenceResponse => ({
            id: data.id,
            failed_dates: data.failed_dates.map(fromApiDate),
          }),
        ),
    onSuccess() {
      return client.invalidateQueries({
        queryKey: interdepartmentalSpaceQueryKey(spaceId),
      });
    },
  });
};

/** PATCH /bookings/departmental-spaces/recurrences/{recurrenceId} */
export const useUpdateSpaceRecurrence = (spaceId: string) => {
  const spacesClient = useDepartmentalSpacesClient();
  const client = useQueryClient();

  return useMutation({
    mutationFn: ({
      recurrenceId,
      request,
    }: {
      recurrenceId: string;
      request: UpdateRecurrenceRequest;
    }) =>
      spacesClient
        .updateSpaceRecurrence({
          recurrenceId: Number(recurrenceId),
          updateSpaceRecurrenceRequest: request,
        })
        .then(pluckData),
    onSuccess() {
      return client.invalidateQueries({
        queryKey: interdepartmentalSpaceQueryKey(spaceId),
      });
    },
  });
};

/** DELETE /bookings/departmental-spaces/recurrences/{recurrenceId} */
export const useDeleteSpaceRecurrence = (spaceId: string) => {
  const spacesClient = useDepartmentalSpacesClient();
  const client = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (recurrenceId: string) =>
      spacesClient.deleteSpaceRecurrence({
        recurrenceId: Number(recurrenceId),
      }),
    onSuccess() {
      setTimeoutAccessibilityInfoHelper(
        t('bookingScreen.cancelFeedback'),
        1200,
      );
      return client.invalidateQueries({
        queryKey: interdepartmentalSpaceQueryKey(spaceId),
      });
    },
  });
};

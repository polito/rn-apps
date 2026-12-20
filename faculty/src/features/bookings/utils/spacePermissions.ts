import {
  InterdepartmentalSpace,
  Slot,
  SpacePermissionLevel,
} from '../types/interdepartmentalSpaces';
import { stripIdPrefix } from './userId';

/** Per-space permission levels returned by the service. */
const PERMISSION = {
  /** View the calendar only. */
  view: 1,
  /** Create events and manage the ones requested by the user. */
  manageOwn: 2,
  /** Create events and manage every event. */
  manageAll: 3,
} as const satisfies Record<string, SpacePermissionLevel>;

/**
 * Whether the user may edit or delete an event: the event must come from
 * departmental space booking, and the user needs level 3 (all events) or
 * level 2 as the event's requester. The service still answers 403 if not.
 */
export const canManageSpaceEvent = (
  space: Pick<InterdepartmentalSpace, 'permissionLevel'> | undefined,
  slot: Pick<Slot, 'isCreatedByDepartment' | 'requestedBy'> | undefined,
  userId: string,
) => {
  if (!space || !slot?.isCreatedByDepartment) return false;
  if (space.permissionLevel === PERMISSION.manageAll) return true;
  const requesterId = stripIdPrefix(slot.requestedBy?.id ?? '');
  return (
    space.permissionLevel === PERMISSION.manageOwn &&
    !!userId &&
    requesterId === userId
  );
};

/** Level 2 and up can create events; level 1 only views the calendar. */
export const canCreateSpaceEvent = (
  space: Pick<InterdepartmentalSpace, 'permissionLevel'> | undefined,
) => !!space && space.permissionLevel >= PERMISSION.manageOwn;

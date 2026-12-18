import {TpActionKind} from './tpActionKind';
import localDateInZone from './localDateInZone';
import tpDayIntervalUtc from './tpDayIntervalUtc';
import {utcToLocalTime} from './timezoneHelpers';

export type TpDayCalendarPlacement = 'timed' | 'allDay' | 'unscheduled';

export interface TpDayCalendarActionInput {
  readonly actionId: string;
  readonly kind: TpActionKind | string;
  readonly title: string;
  readonly sortOrder: number;
  readonly startTime?: string;
  readonly endTime?: string;
  readonly durationMinutes?: number;
  readonly checkInAt?: string;
  readonly checkOutAt?: string;
  readonly checkInTimezone?: string;
  readonly checkOutTimezone?: string;
  readonly travelDepartAt?: string;
  readonly travelArriveAt?: string;
}

export interface TpDayCalendarBlock {
  readonly actionId: string;
  readonly kind: TpActionKind | string;
  readonly title: string;
  readonly sortOrder: number;
  readonly placement: TpDayCalendarPlacement;
  readonly startMinutes?: number;
  readonly endMinutes?: number;
  readonly timeLabel?: string;
}

export interface TpDayCalendarBlocksInput {
  readonly calendarDate: string;
  readonly tripTimezone: string;
  readonly actions: readonly TpDayCalendarActionInput[];
}

const MINUTES_PER_DAY = 24 * 60;
const DEFAULT_DURATION = 60;

function parseClockTime(time: string | undefined): number | undefined {
  if (time === undefined || time === '') {
    return undefined;
  }
  const match = time.match(/^(\d{1,2}):(\d{2})/);
  if (match === null || match[1] === undefined || match[2] === undefined) {
    return undefined;
  }
  const hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  if (Number.isNaN(hour) || Number.isNaN(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return undefined;
  }
  return hour * 60 + minute;
}

export function formatTpDayCalendarMinutes(minutes: number): string {
  const clamped = Math.max(0, Math.min(MINUTES_PER_DAY - 1, Math.round(minutes)));
  const hour = Math.floor(clamped / 60);
  const minute = clamped % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function formatRangeLabel(startMinutes: number, endMinutes: number): string {
  return `${formatTpDayCalendarMinutes(startMinutes)}–${formatTpDayCalendarMinutes(endMinutes)}`;
}

function normalizeTimedRange(startMinutes: number, endMinutes: number): {startMinutes: number; endMinutes: number} {
  const start = Math.max(0, Math.min(MINUTES_PER_DAY, startMinutes));
  let end = Math.max(0, Math.min(MINUTES_PER_DAY, endMinutes));
  if (end <= start) {
    end = Math.min(MINUTES_PER_DAY, start + DEFAULT_DURATION);
  }
  return {startMinutes: start, endMinutes: end};
}

function clipInstantSpanToDayMinutes(
  spanStartIso: string,
  spanEndIso: string,
  calendarDate: string,
  tripTimezone: string,
): {startMinutes: number; endMinutes: number} | undefined {
  const spanStart = Date.parse(spanStartIso);
  const spanEnd = Date.parse(spanEndIso);
  if (Number.isNaN(spanStart) || Number.isNaN(spanEnd)) {
    return undefined;
  }
  const {startMs: dayStartMs, endMs: dayEndMs} = tpDayIntervalUtc(calendarDate, tripTimezone);
  const clipStart = Math.max(spanStart, dayStartMs);
  const clipEnd = Math.min(spanEnd, dayEndMs);
  if (clipEnd <= clipStart) {
    return undefined;
  }
  return normalizeTimedRange((clipStart - dayStartMs) / 60_000, (clipEnd - dayStartMs) / 60_000);
}

function minutesOnCalendarDayFromInstant(
  instantIso: string,
  ianaZone: string,
  calendarDate: string,
): number | undefined {
  if (localDateInZone(instantIso, ianaZone) !== calendarDate) {
    return undefined;
  }
  const local = utcToLocalTime(instantIso, ianaZone);
  return parseClockTime(local.slice(11, 16));
}

function stayBlockForDay(
  input: TpDayCalendarBlocksInput,
  action: TpDayCalendarActionInput,
): TpDayCalendarBlock | undefined {
  if (action.checkInAt === undefined || action.checkOutAt === undefined) {
    return undefined;
  }
  const checkInTz = action.checkInTimezone ?? input.tripTimezone;
  const checkOutTz = action.checkOutTimezone ?? input.tripTimezone;
  const checkInDay = localDateInZone(action.checkInAt, checkInTz);
  const checkOutDay = localDateInZone(action.checkOutAt, checkOutTz);
  if (checkInDay === '' || checkOutDay === '') {
    return undefined;
  }
  const {calendarDate} = input;
  if (calendarDate < checkInDay || calendarDate > checkOutDay) {
    return undefined;
  }
  if (checkInDay === checkOutDay && calendarDate === checkInDay) {
    const start = minutesOnCalendarDayFromInstant(action.checkInAt, checkInTz, calendarDate);
    const end = minutesOnCalendarDayFromInstant(action.checkOutAt, checkOutTz, calendarDate);
    if (start === undefined || end === undefined) {
      return undefined;
    }
    const range = normalizeTimedRange(start, end);
    return {
      actionId: action.actionId,
      kind: action.kind,
      title: action.title,
      sortOrder: action.sortOrder,
      placement: 'timed',
      startMinutes: range.startMinutes,
      endMinutes: range.endMinutes,
      timeLabel: formatRangeLabel(range.startMinutes, range.endMinutes),
    };
  }
  if (calendarDate > checkInDay && calendarDate < checkOutDay) {
    return {
      actionId: action.actionId,
      kind: action.kind,
      title: action.title,
      sortOrder: action.sortOrder,
      placement: 'allDay',
      timeLabel: 'All day',
    };
  }
  if (calendarDate === checkInDay) {
    const start = minutesOnCalendarDayFromInstant(action.checkInAt, checkInTz, calendarDate);
    if (start === undefined) {
      return undefined;
    }
    const range = normalizeTimedRange(start, MINUTES_PER_DAY);
    return {
      actionId: action.actionId,
      kind: action.kind,
      title: action.title,
      sortOrder: action.sortOrder,
      placement: 'timed',
      startMinutes: range.startMinutes,
      endMinutes: range.endMinutes,
      timeLabel: `${formatTpDayCalendarMinutes(range.startMinutes)} →`,
    };
  }
  const end = minutesOnCalendarDayFromInstant(action.checkOutAt, checkOutTz, calendarDate);
  if (end === undefined) {
    return undefined;
  }
  const range = normalizeTimedRange(0, end);
  return {
    actionId: action.actionId,
    kind: action.kind,
    title: action.title,
    sortOrder: action.sortOrder,
    placement: 'timed',
    startMinutes: range.startMinutes,
    endMinutes: range.endMinutes,
    timeLabel: `→ ${formatTpDayCalendarMinutes(range.endMinutes)}`,
  };
}

function activityBlock(action: TpDayCalendarActionInput): TpDayCalendarBlock {
  const start = parseClockTime(action.startTime);
  if (start === undefined) {
    return {
      actionId: action.actionId,
      kind: action.kind,
      title: action.title,
      sortOrder: action.sortOrder,
      placement: 'unscheduled',
    };
  }
  const endFromField = parseClockTime(action.endTime);
  const end =
    endFromField ??
    (action.durationMinutes !== undefined
      ? start + action.durationMinutes
      : start + DEFAULT_DURATION);
  const range = normalizeTimedRange(start, end);
  return {
    actionId: action.actionId,
    kind: action.kind,
    title: action.title,
    sortOrder: action.sortOrder,
    placement: 'timed',
    startMinutes: range.startMinutes,
    endMinutes: range.endMinutes,
    timeLabel: formatRangeLabel(range.startMinutes, range.endMinutes),
  };
}

function travelBlock(
  input: TpDayCalendarBlocksInput,
  action: TpDayCalendarActionInput,
): TpDayCalendarBlock {
  if (action.travelDepartAt !== undefined && action.travelArriveAt !== undefined) {
    const clipped = clipInstantSpanToDayMinutes(
      action.travelDepartAt,
      action.travelArriveAt,
      input.calendarDate,
      input.tripTimezone,
    );
    if (clipped !== undefined) {
      return {
        actionId: action.actionId,
        kind: action.kind,
        title: action.title,
        sortOrder: action.sortOrder,
        placement: 'timed',
        startMinutes: clipped.startMinutes,
        endMinutes: clipped.endMinutes,
        timeLabel: formatRangeLabel(clipped.startMinutes, clipped.endMinutes),
      };
    }
  }
  const start = parseClockTime(action.startTime);
  if (start !== undefined) {
    const end =
      parseClockTime(action.endTime) ??
      (action.durationMinutes !== undefined ? start + action.durationMinutes : start + DEFAULT_DURATION);
    const range = normalizeTimedRange(start, end);
    return {
      actionId: action.actionId,
      kind: action.kind,
      title: action.title,
      sortOrder: action.sortOrder,
      placement: 'timed',
      startMinutes: range.startMinutes,
      endMinutes: range.endMinutes,
      timeLabel: formatRangeLabel(range.startMinutes, range.endMinutes),
    };
  }
  return {
    actionId: action.actionId,
    kind: action.kind,
    title: action.title,
    sortOrder: action.sortOrder,
    placement: 'unscheduled',
  };
}

function blockForAction(input: TpDayCalendarBlocksInput, action: TpDayCalendarActionInput): TpDayCalendarBlock {
  if (action.kind === TpActionKind.STAY) {
    const stay = stayBlockForDay(input, action);
    if (stay !== undefined) {
      return stay;
    }
    return {
      actionId: action.actionId,
      kind: action.kind,
      title: action.title,
      sortOrder: action.sortOrder,
      placement: 'unscheduled',
    };
  }
  if (action.kind === TpActionKind.TRAVEL) {
    return travelBlock(input, action);
  }
  if (action.kind === TpActionKind.ACTIVITY) {
    return activityBlock(action);
  }
  return {
    actionId: action.actionId,
    kind: action.kind,
    title: action.title,
    sortOrder: action.sortOrder,
    placement: 'unscheduled',
  };
}

export default function tpDayCalendarBlocks(input: TpDayCalendarBlocksInput): readonly TpDayCalendarBlock[] {
  const seen = new Set<string>();
  const blocks = input.actions.flatMap((action) => {
    if (seen.has(action.actionId)) {
      return [];
    }
    seen.add(action.actionId);
    return [blockForAction(input, action)];
  });
  const placementOrder: Record<TpDayCalendarPlacement, number> = {allDay: 0, timed: 1, unscheduled: 2};
  return [...blocks].sort((a, b) => {
    const byPlacement = placementOrder[a.placement] - placementOrder[b.placement];
    if (byPlacement !== 0) {
      return byPlacement;
    }
    if (a.placement === 'timed' && b.placement === 'timed') {
      return (a.startMinutes ?? 0) - (b.startMinutes ?? 0);
    }
    return a.sortOrder - b.sortOrder;
  });
}
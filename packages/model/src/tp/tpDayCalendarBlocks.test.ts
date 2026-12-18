import {TpActionKind} from './tpActionKind';
import tpDayCalendarBlocks from './tpDayCalendarBlocks';
import {localTimeToUtc} from './timezoneHelpers';

describe('tpDayCalendarBlocks', () => {
  const calendarDate = '2026-06-02';
  const tripTimezone = 'Asia/Tokyo';

  it('places timed activities from start and end time', () => {
    const blocks = tpDayCalendarBlocks({
      calendarDate,
      tripTimezone,
      actions: [
        {
          actionId: 'a1',
          kind: TpActionKind.ACTIVITY,
          title: 'Museum',
          sortOrder: 0,
          startTime: '10:00',
          endTime: '12:30',
        },
      ],
    });
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.placement).toBe('timed');
    expect(blocks[0]?.startMinutes).toBe(600);
    expect(blocks[0]?.endMinutes).toBe(750);
  });

  it('marks activities without times as unscheduled', () => {
    const blocks = tpDayCalendarBlocks({
      calendarDate,
      tripTimezone,
      actions: [{actionId: 'n1', kind: TpActionKind.NOTE, title: 'Note', sortOrder: 0}],
    });
    expect(blocks[0]?.placement).toBe('unscheduled');
  });

  it('clips travel instants to the trip day', () => {
    const depart = localTimeToUtc('2026-06-02T09:00:00', tripTimezone);
    const arrive = localTimeToUtc('2026-06-02T11:15:00', tripTimezone);
    const blocks = tpDayCalendarBlocks({
      calendarDate,
      tripTimezone,
      actions: [
        {
          actionId: 't1',
          kind: TpActionKind.TRAVEL,
          title: 'Shinkansen',
          sortOrder: 0,
          travelDepartAt: depart,
          travelArriveAt: arrive,
        },
      ],
    });
    expect(blocks[0]?.placement).toBe('timed');
    expect(blocks[0]?.startMinutes).toBe(9 * 60);
    expect(blocks[0]?.endMinutes).toBe(11 * 60 + 15);
  });

  it('shows middle stay nights as all day', () => {
    const blocks = tpDayCalendarBlocks({
      calendarDate,
      tripTimezone,
      actions: [
        {
          actionId: 's1',
          kind: TpActionKind.STAY,
          title: 'Hotel',
          sortOrder: 0,
          checkInAt: localTimeToUtc('2026-06-01T15:00:00', tripTimezone),
          checkOutAt: localTimeToUtc('2026-06-04T11:00:00', tripTimezone),
          checkInTimezone: tripTimezone,
          checkOutTimezone: tripTimezone,
        },
      ],
    });
    expect(blocks[0]?.placement).toBe('allDay');
  });
});
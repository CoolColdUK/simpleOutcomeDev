'use client';

import {Box, HStack, Stack, Text} from '@chakra-ui/react';
import {
  formatTpDayCalendarMinutes,
  tpActionKindBackgroundColor,
  type TpActionKindColors,
  type TpDayCalendarBlock,
} from '@so/model';
import TripTpExpandableCard from '@/components/tp/TripTpExpandableCard';

export interface TripDayCalendarViewProps {
  readonly calendarDate: string;
  readonly blocks: readonly TpDayCalendarBlock[];
  readonly actionKindColors: TpActionKindColors | undefined;
  readonly onSelectAction?: (actionId: string) => void;
}

const PX_PER_MINUTE = 1.25;
const DEFAULT_VIEW_START = 6 * 60;
const DEFAULT_VIEW_END = 22 * 60;
const MIN_BLOCK_HEIGHT_PX = 28;

function hourMarks(startMinutes: number, endMinutes: number): readonly number[] {
  const firstHour = Math.ceil(startMinutes / 60) * 60;
  const marks: number[] = [];
  for (let minute = firstHour; minute < endMinutes; minute += 60) {
    marks.push(minute);
  }
  return marks;
}

export default function TripDayCalendarView({
  calendarDate,
  blocks,
  actionKindColors,
  onSelectAction,
}: TripDayCalendarViewProps) {
  const timed = blocks.filter(
    (block): block is TpDayCalendarBlock & {startMinutes: number; endMinutes: number} =>
      block.placement === 'timed' && block.startMinutes !== undefined && block.endMinutes !== undefined,
  );
  const allDay = blocks.filter((block) => block.placement === 'allDay');
  const unscheduled = blocks.filter((block) => block.placement === 'unscheduled');

  const timedStart = timed.length > 0 ? Math.min(...timed.map((b) => b.startMinutes)) : DEFAULT_VIEW_START;
  const timedEnd = timed.length > 0 ? Math.max(...timed.map((b) => b.endMinutes)) : DEFAULT_VIEW_END;
  const viewStart = Math.min(DEFAULT_VIEW_START, Math.floor(timedStart / 60) * 60);
  const viewEnd = Math.max(DEFAULT_VIEW_END, Math.ceil(timedEnd / 60) * 60);
  const viewHeightPx = (viewEnd - viewStart) * PX_PER_MINUTE;
  const marks = hourMarks(viewStart, viewEnd);

  return (
    <TripTpExpandableCard title="Day schedule" defaultExpanded>
      <Stack gap={3}>
        <Text fontSize="sm" color="fg.muted">
          {calendarDate} · local times use your trip timezone
        </Text>
        {allDay.length > 0 ? (
          <Stack gap={1}>
            <Text fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="uppercase">
              All day
            </Text>
            {allDay.map((block) => (
              <ScheduleChip
                key={block.actionId}
                block={block}
                actionKindColors={actionKindColors}
                onSelect={onSelectAction}
              />
            ))}
          </Stack>
        ) : null}
        <Box position="relative" borderWidth="1px" borderRadius="md" bg="bg.subtle" overflow="hidden">
          <HStack align="stretch" gap={0}>
            <Stack
              w="52px"
              flexShrink={0}
              position="relative"
              h={`${viewHeightPx}px`}
              borderRightWidth="1px"
              borderColor="border.subtle"
              bg="bg.paper"
            >
              {marks.map((minute) => (
                <Text
                  key={minute}
                  position="absolute"
                  top={`${(minute - viewStart) * PX_PER_MINUTE - 8}px`}
                  left={2}
                  fontSize="xs"
                  color="fg.muted"
                >
                  {formatTpDayCalendarMinutes(minute)}
                </Text>
              ))}
            </Stack>
            <Box flex="1" position="relative" h={`${viewHeightPx}px`}>
              {marks.map((minute) => (
                <Box
                  key={minute}
                  position="absolute"
                  left={0}
                  right={0}
                  top={`${(minute - viewStart) * PX_PER_MINUTE}px`}
                  borderTopWidth="1px"
                  borderColor="border.subtle"
                  opacity={0.7}
                />
              ))}
              {timed.map((block) => {
                const topPx = (block.startMinutes - viewStart) * PX_PER_MINUTE;
                const heightPx = Math.max(
                  MIN_BLOCK_HEIGHT_PX,
                  (block.endMinutes - block.startMinutes) * PX_PER_MINUTE,
                );
                const bg = tpActionKindBackgroundColor(actionKindColors, block.kind);
                return (
                  <Box
                    key={block.actionId}
                    position="absolute"
                    left={2}
                    right={2}
                    top={`${topPx}px`}
                    h={`${heightPx}px`}
                    borderWidth="1px"
                    borderColor="border.emphasized"
                    borderRadius="md"
                    bg={bg ?? 'bg.paper'}
                    px={2}
                    py={1}
                    overflow="hidden"
                    cursor={onSelectAction === undefined ? 'default' : 'pointer'}
                    onClick={() => onSelectAction?.(block.actionId)}
                  >
                    <Text fontSize="xs" fontWeight="semibold" lineClamp={2}>
                      {block.title}
                    </Text>
                    {block.timeLabel !== undefined ? (
                      <Text fontSize="xs" color="fg.muted">
                        {block.timeLabel}
                      </Text>
                    ) : null}
                  </Box>
                );
              })}
            </Box>
          </HStack>
        </Box>
        {unscheduled.length > 0 ? (
          <Stack gap={1}>
            <Text fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="uppercase">
              No time set
            </Text>
            {unscheduled.map((block) => (
              <ScheduleChip
                key={block.actionId}
                block={block}
                actionKindColors={actionKindColors}
                onSelect={onSelectAction}
              />
            ))}
          </Stack>
        ) : null}
        {blocks.length === 0 ? <Text color="fg.muted">No actions on this day yet.</Text> : null}
      </Stack>
    </TripTpExpandableCard>
  );
}

interface ScheduleChipProps {
  readonly block: TpDayCalendarBlock;
  readonly actionKindColors: TpActionKindColors | undefined;
  readonly onSelect?: (actionId: string) => void;
}

function ScheduleChip({block, actionKindColors, onSelect}: ScheduleChipProps) {
  const bg = tpActionKindBackgroundColor(actionKindColors, block.kind);
  return (
    <Box
      borderWidth="1px"
      borderColor="border.emphasized"
      borderRadius="md"
      bg={bg ?? 'bg.paper'}
      px={2}
      py={1}
      cursor={onSelect === undefined ? 'default' : 'pointer'}
      onClick={() => onSelect?.(block.actionId)}
    >
      <HStack justify="space-between" gap={2}>
        <Text fontSize="sm" fontWeight="medium" lineClamp={1}>
          {block.title}
        </Text>
        {block.timeLabel !== undefined ? (
          <Text fontSize="xs" color="fg.muted" flexShrink={0}>
            {block.timeLabel}
          </Text>
        ) : null}
      </HStack>
    </Box>
  );
}
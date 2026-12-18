'use client';

import {Box, HStack, Text} from '@chakra-ui/react';
import {useDroppable} from '@dnd-kit/core';
import {TODO_ARCHIVE_COLUMN_ID} from '@so/model';
import type {DbTodoColumn} from '@/lib/api/db/listDbTodoColumns';
import {todoColumnLaneDroppableId} from '@/lib/todo/todoColumnLaneDroppable';

export interface TodoListBoardColumnLanesOverlayProps {
  readonly columns: readonly DbTodoColumn[];
  readonly highlightColumnId: string | undefined;
  readonly showArchiveLane: boolean;
}

const LANE_MIN_WIDTH = '7.5rem';

export default function TodoListBoardColumnLanesOverlay({
  columns,
  highlightColumnId,
  showArchiveLane,
}: TodoListBoardColumnLanesOverlayProps) {
  return (
    <Box
      className="no-print"
      position="fixed"
      left={0}
      right={0}
      bottom={0}
      zIndex={40}
      px={3}
      pb={3}
      pt={4}
      pointerEvents="none"
      bgGradient="linear(to-t, bg/95, bg/70, transparent)"
    >
      <Text fontSize="xs" color="fg.muted" textAlign="center" mb={2} pointerEvents="none">
        Drop on a column below · scroll for more columns
      </Text>
      <Box overflowX="auto" overflowY="hidden" pointerEvents="auto" pb={1} css={{WebkitOverflowScrolling: 'touch'}}>
        <HStack gap={2} align="stretch" w="max-content" minW="100%" px={1}>
          {columns.map((column) => (
            <TodoListBoardColumnLane
              key={column.id}
              droppableId={todoColumnLaneDroppableId(column.id)}
              label={column.title}
              active={highlightColumnId === column.id}
            />
          ))}
          {showArchiveLane ? (
            <TodoListBoardColumnLane
              droppableId={todoColumnLaneDroppableId(TODO_ARCHIVE_COLUMN_ID)}
              label="Archive"
              active={highlightColumnId === TODO_ARCHIVE_COLUMN_ID}
            />
          ) : null}
        </HStack>
      </Box>
    </Box>
  );
}

interface TodoListBoardColumnLaneProps {
  readonly droppableId: string;
  readonly label: string;
  readonly active: boolean;
}

function TodoListBoardColumnLane({droppableId, label, active}: TodoListBoardColumnLaneProps) {
  const {setNodeRef} = useDroppable({id: droppableId});

  return (
    <Box
      ref={setNodeRef}
      flexShrink={0}
      minW={LANE_MIN_WIDTH}
      maxW="10rem"
      minH="4.5rem"
      borderWidth="2px"
      borderStyle="dashed"
      borderColor={active ? 'colorPalette.solid' : 'border.emphasized'}
      borderRadius="md"
      bg={active ? 'colorPalette.subtle' : 'bg.paper'}
      opacity={active ? 1 : 0.88}
      display="flex"
      alignItems="center"
      justifyContent="center"
      px={2}
      py={2}
      colorPalette="brand"
    >
      <Text fontSize="sm" fontWeight="semibold" textAlign="center" lineClamp={3}>
        {label}
      </Text>
    </Box>
  );
}
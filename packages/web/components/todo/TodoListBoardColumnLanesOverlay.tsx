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

export default function TodoListBoardColumnLanesOverlay({
  columns,
  highlightColumnId,
  showArchiveLane,
}: TodoListBoardColumnLanesOverlayProps) {
  return (
    <Box
      className="no-print"
      position="fixed"
      inset={0}
      zIndex={40}
      pointerEvents="none"
      aria-hidden={false}
    >
      <HStack gap={0} align="stretch" h="100%" w="100%">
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
      <Box position="fixed" left={0} right={0} bottom={4} pointerEvents="none" px={4}>
        <Text fontSize="sm" color="fg.muted" textAlign="center" textShadow="0 0 8px var(--chakra-colors-bg)">
          Slide left or right into a column to move the card
        </Text>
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
  const {setNodeRef, isOver} = useDroppable({id: droppableId});
  const highlighted = active || isOver;

  return (
    <Box
      ref={setNodeRef}
      flex="1"
      minW={0}
      h="100%"
      pointerEvents="auto"
      borderRightWidth="1px"
      borderColor={highlighted ? 'colorPalette.solid' : 'whiteAlpha.300'}
      bg={highlighted ? 'colorPalette.emphasized' : 'bg'}
      opacity={highlighted ? 0.28 : 0.12}
      colorPalette="brand"
      transition="opacity 0.12s, background 0.12s"
      position="relative"
    >
      <Text
        position="absolute"
        top={3}
        left={0}
        right={0}
        px={2}
        fontSize="sm"
        fontWeight="bold"
        textAlign="center"
        lineClamp={3}
        pointerEvents="none"
        opacity={highlighted ? 1 : 0.85}
      >
        {label}
      </Text>
    </Box>
  );
}
import {TODO_ARCHIVE_COLUMN_ID} from '@so/model';

const TODO_COLUMN_LANE_PREFIX = 'todo-column-lane:';

export function todoColumnLaneDroppableId(columnOrArchiveId: string): string {
  return `${TODO_COLUMN_LANE_PREFIX}${columnOrArchiveId}`;
}

export function parseTodoColumnLaneDroppableId(id: string): string | undefined {
  if (!id.startsWith(TODO_COLUMN_LANE_PREFIX)) {
    return undefined;
  }
  const parsed = id.slice(TODO_COLUMN_LANE_PREFIX.length);
  return parsed === '' ? undefined : parsed;
}

export function isTodoColumnLaneDroppableId(id: string): boolean {
  return parseTodoColumnLaneDroppableId(id) !== undefined;
}

export function normalizeTodoCardDragOverId(overId: string): string {
  return parseTodoColumnLaneDroppableId(overId) ?? overId;
}

export function isTodoColumnLaneOrColumnDropTarget(overId: string, columnIds: readonly string[]): boolean {
  if (isTodoColumnLaneDroppableId(overId)) {
    return true;
  }
  const normalized = normalizeTodoCardDragOverId(overId);
  if (normalized === TODO_ARCHIVE_COLUMN_ID) {
    return true;
  }
  return columnIds.includes(normalized);
}
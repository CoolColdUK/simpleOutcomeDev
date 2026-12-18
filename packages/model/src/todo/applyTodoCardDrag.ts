import {TODO_ARCHIVE_COLUMN_ID} from './constants';

export interface TodoCardSortItem {
  readonly id: string;
  readonly columnId: string | undefined;
}

export interface ApplyTodoCardDragInput {
  readonly cards: readonly TodoCardSortItem[];
  readonly activeId: string;
  readonly overId: string;
  readonly columnIds: readonly string[];
}

function destColumnId(
  overId: string,
  columnIds: readonly string[],
  cards: readonly TodoCardSortItem[],
): string | undefined {
  if (overId === TODO_ARCHIVE_COLUMN_ID) {
    return undefined;
  }
  if (columnIds.includes(overId)) {
    return overId;
  }
  return cards.find((c) => c.id === overId)?.columnId;
}

function moveItem<T>(items: readonly T[], from: number, to: number): readonly T[] {
  if (from === to) {
    return items;
  }
  const next = [...items];
  const removed = next.splice(from, 1);
  const moved = removed[0];
  if (moved === undefined) {
    return items;
  }
  next.splice(to, 0, moved);
  return next;
}

export default function applyTodoCardDrag(input: ApplyTodoCardDragInput): readonly TodoCardSortItem[] | undefined {
  const {cards, activeId, overId, columnIds} = input;
  if (activeId === overId) {
    return undefined;
  }
  const active = cards.find((c) => c.id === activeId);
  if (active === undefined) {
    return undefined;
  }
  const dest = destColumnId(overId, columnIds, cards);
  const withoutActive = cards.filter((c) => c.id !== activeId);
  const destColumnCards = cards.filter((c) => c.columnId === dest);
  const activeIndexInDest = destColumnCards.findIndex((c) => c.id === activeId);
  const overCardIndexInDest = columnIds.includes(overId) ? -1 : destColumnCards.findIndex((c) => c.id === overId);

  const destNext =
    active.columnId === dest && activeIndexInDest >= 0 && overCardIndexInDest >= 0
      ? moveItem(destColumnCards, activeIndexInDest, overCardIndexInDest)
      : (() => {
          const destCards = withoutActive.filter((c) => c.columnId === dest);
          const insertAt = destCards.findIndex((c) => c.id === overId);
          const at = insertAt >= 0 ? insertAt : destCards.length;
          return [...destCards.slice(0, at), {id: active.id, columnId: dest}, ...destCards.slice(at)];
        })();

  const rest = withoutActive.filter((c) => c.columnId !== dest);
  const next = [...rest, ...destNext];
  const same = next.every(
    (item, index) => item.id === cards[index]?.id && item.columnId === cards[index]?.columnId,
  );
  if (same) {
    return undefined;
  }
  return next;
}

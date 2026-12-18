import type {DbTodoCard} from '@/lib/api/db/mapDbTodoCard';

export default function listTodoCardsChangedByReorder(
  before: readonly DbTodoCard[],
  after: readonly DbTodoCard[],
): readonly DbTodoCard[] {
  const beforeById = new Map(before.map((card) => [card.id, card]));
  return after.filter((card) => {
    const prev = beforeById.get(card.id);
    return prev === undefined || prev.sortOrder !== card.sortOrder || prev.columnId !== card.columnId;
  });
}
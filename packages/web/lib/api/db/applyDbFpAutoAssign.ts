import {buildFpAutoAssignPreview} from '@so/model';
import listDbFpCategories from '@/lib/api/db/listDbFpCategories';
import listDbFpFilters from '@/lib/api/db/listDbFpFilters';
import listDbFpTransactions from '@/lib/api/db/listDbFpTransactions';
import applyDbFpAutoAssignUpdates from '@/lib/api/db/applyDbFpAutoAssignUpdates';
import fpRulesFromFilters from '@/lib/fp/fpRulesFromFilters';

export default async function applyDbFpAutoAssign(podId: string): Promise<number> {
  const [categories, filters, transactions] = await Promise.all([
    listDbFpCategories(podId),
    listDbFpFilters(podId),
    listDbFpTransactions(podId, {onlyUncategorised: true, archived: false}),
  ]);
  const rules = fpRulesFromFilters(categories, filters);
  const updates = buildFpAutoAssignPreview(
    transactions.map((t) => ({
      id: t.id,
      accountId: t.accountId,
      postedDate: t.postedDate,
      description: t.description,
      recipient: t.recipient,
      amount: t.amount,
      archived: t.archived,
      categoryId: t.categoryId,
    })),
    rules,
  );
  const uniqueUpdates = updates
    .filter((row) => row.kind === 'unique')
    .map((row) => ({transactionId: row.transactionId, categoryId: row.categoryId}));
  return applyDbFpAutoAssignUpdates(uniqueUpdates, {confirmed: false});
}

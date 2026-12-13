import {listFpAutoAssignCategoryMatches, type FpAutoAssignTarget} from '@so/model';

export default function transactionsMatchingFpFilterRule<T extends FpAutoAssignTarget>(
  transactions: readonly T[],
  rule: string,
): readonly T[] {
  const rules = [{id: 'draft', filters: [rule]}];
  return transactions.filter(
    (transaction) =>
      listFpAutoAssignCategoryMatches(
        {
          description: transaction.description,
          recipient: transaction.recipient,
          amount: transaction.amount,
        },
        rules,
      ).length === 1,
  );
}

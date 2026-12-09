import matchesFpAutoAssignAmount from './matchesFpAutoAssignAmount';
import parseFpAutoAssignRule from './parseFpAutoAssignRule';

/** Stored auto-assign rule string, e.g. `RECIPIENT=H,AMOUNT<50`. */
export type FpCategoryFilter = string;

export interface FpCategoryRule {
  readonly id: string;
  readonly filters: readonly FpCategoryFilter[];
  readonly isGroup?: boolean;
}

export interface FpAutoAssignTarget {
  readonly description: string;
  readonly recipient: string;
  readonly amount: number;
}

function containsPartial(haystack: string, needle: string): boolean {
  if (needle.trim() === '') {
    return false;
  }
  const normalizeWhitespace = (value: string): string =>
    value.trim().replace(/\s+/g, ' ').toLowerCase();
  return normalizeWhitespace(haystack).includes(normalizeWhitespace(needle));
}

function filterMatches(tx: FpAutoAssignTarget, filter: FpCategoryFilter): boolean {
  const rule = parseFpAutoAssignRule(filter);
  if (rule === undefined) {
    return false;
  }
  if (rule.description !== undefined && !containsPartial(tx.description, rule.description)) {
    return false;
  }
  if (rule.recipient !== undefined && !containsPartial(tx.recipient, rule.recipient)) {
    return false;
  }
  if (
    rule.amount !== undefined ||
    rule.amountMin !== undefined ||
    rule.amountMax !== undefined
  ) {
    if (!matchesFpAutoAssignAmount(tx.amount, rule)) {
      return false;
    }
  }
  return true;
}

export function listFpAutoAssignCategoryMatches(
  tx: FpAutoAssignTarget,
  categories: readonly FpCategoryRule[],
): readonly string[] {
  return categories
    .filter((cat) => cat.isGroup !== true && cat.filters.some((f) => filterMatches(tx, f)))
    .map((cat) => cat.id);
}

export default function matchFpAutoAssignCategory(
  tx: FpAutoAssignTarget,
  categories: readonly FpCategoryRule[],
): string | undefined {
  const matched = listFpAutoAssignCategoryMatches(tx, categories);
  if (matched.length !== 1) {
    return undefined;
  }
  return matched[0];
}

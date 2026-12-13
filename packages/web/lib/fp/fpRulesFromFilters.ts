import type {FpCategoryRule} from '@so/model';

export interface FpRuleSource {
  readonly id: string;
  readonly isGroup: boolean;
}

export interface FpRuleFilter {
  readonly categoryId: string;
  readonly rule: string;
}

export default function fpRulesFromFilters(
  categories: readonly FpRuleSource[],
  filters: readonly FpRuleFilter[],
): readonly FpCategoryRule[] {
  return categories.map((category) => ({
    id: category.id,
    isGroup: category.isGroup,
    filters: filters.filter((filter) => filter.categoryId === category.id).map((filter) => filter.rule),
  }));
}

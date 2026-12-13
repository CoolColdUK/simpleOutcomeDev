import {formatFpAutoAssignRule, parseFpAutoAssignRule} from '@so/model';

export default function canonicalFpFilterRules(filters: readonly string[]): readonly string[] | undefined {
  const rules = filters.map((filter) => {
    const parsed = parseFpAutoAssignRule(filter);
    if (parsed === undefined) {
      return undefined;
    }
    return formatFpAutoAssignRule(parsed);
  });
  if (rules.some((rule) => rule === undefined)) {
    return undefined;
  }
  return rules.flatMap((rule) => (rule === undefined ? [] : [rule]));
}

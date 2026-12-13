import {
  FpAmountOperator,
  formatFpAutoAssignRule,
  parseFpAutoAssignRule,
} from '@so/model';

export type FpFilterAmountMode = 'none' | 'compare' | 'range';

export interface FpFilterRuleDraft {
  readonly description: string;
  readonly recipient: string;
  readonly amountMode: FpFilterAmountMode;
  readonly amount: string;
  readonly amountOperator: FpAmountOperator;
  readonly amountMin: string;
  readonly amountMax: string;
}

export interface FpFilterRuleSeed {
  readonly description: string;
  readonly recipient: string;
  readonly amount: number;
}

export function emptyFpFilterRuleDraft(): FpFilterRuleDraft {
  return {
    description: '',
    recipient: '',
    amountMode: 'none',
    amount: '',
    amountOperator: FpAmountOperator.EQ,
    amountMin: '',
    amountMax: '',
  };
}

function parseOptionalAmount(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return undefined;
  }
  const value = Number(trimmed);
  if (Number.isNaN(value)) {
    return undefined;
  }
  return value;
}

export function fpFilterRuleDraftFromRule(rule: string): FpFilterRuleDraft {
  const parsed = parseFpAutoAssignRule(rule);
  const empty = emptyFpFilterRuleDraft();
  if (parsed === undefined) {
    return empty;
  }
  if (parsed.amount !== undefined) {
    return {
      ...empty,
      description: parsed.description ?? '',
      recipient: parsed.recipient ?? '',
      amountMode: 'compare',
      amount: String(parsed.amount),
      amountOperator: parsed.amountOperator ?? FpAmountOperator.EQ,
    };
  }
  if (parsed.amountMin !== undefined || parsed.amountMax !== undefined) {
    return {
      ...empty,
      description: parsed.description ?? '',
      recipient: parsed.recipient ?? '',
      amountMode: 'range',
      amountMin: parsed.amountMin !== undefined ? String(parsed.amountMin) : '',
      amountMax: parsed.amountMax !== undefined ? String(parsed.amountMax) : '',
    };
  }
  return {
    ...empty,
    description: parsed.description ?? '',
    recipient: parsed.recipient ?? '',
  };
}

export function fpFilterRuleDraftFromTransaction(seed: FpFilterRuleSeed): FpFilterRuleDraft {
  return {
    ...emptyFpFilterRuleDraft(),
    description: seed.description,
    recipient: seed.recipient,
    amountMode: 'compare',
    amount: String(seed.amount),
    amountOperator: FpAmountOperator.EQ,
  };
}

export function formatFpFilterRuleDraft(draft: FpFilterRuleDraft): string | undefined {
  const amountValue = draft.amountMode === 'compare' ? parseOptionalAmount(draft.amount) : undefined;
  const minValue = draft.amountMode === 'range' ? parseOptionalAmount(draft.amountMin) : undefined;
  const maxValue = draft.amountMode === 'range' ? parseOptionalAmount(draft.amountMax) : undefined;
  if (draft.amountMode === 'compare' && amountValue === undefined) {
    return undefined;
  }
  if (draft.amountMode === 'range' && minValue === undefined && maxValue === undefined) {
    return undefined;
  }
  return formatFpAutoAssignRule({
    description: draft.description,
    recipient: draft.recipient,
    amount: amountValue,
    amountOperator: amountValue === undefined ? undefined : draft.amountOperator,
    amountMin: minValue,
    amountMinOperator: minValue === undefined ? undefined : FpAmountOperator.GTE,
    amountMax: maxValue,
    amountMaxOperator: maxValue === undefined ? undefined : FpAmountOperator.LTE,
  });
}

'use client';

import {Field, HStack, Input, NativeSelect, Stack, Text} from '@chakra-ui/react';
import {FpAmountOperator, fpAmountOperatorLabel} from '@so/model';
import AppInfoTooltip from '@/components/app/AppInfoTooltip';
import type {FpFilterAmountMode, FpFilterRuleDraft} from '@/components/fp/fpFilterRuleDraft';

export interface FpFilterRuleFieldsProps {
  readonly draft: FpFilterRuleDraft;
  readonly onChange: (next: FpFilterRuleDraft) => void;
}

const AMOUNT_SIGN_TOOLTIP =
  'Use negative amounts for expenses (money out). Income and refunds are positive.';

const AMOUNT_RANGE_TOOLTIP =
  'Range uses inclusive bounds: amount must be greater than or equal to the minimum and less than or equal to the maximum (both endpoints count). You can set only a minimum or only a maximum.';

export default function FpFilterRuleFields({draft, onChange}: FpFilterRuleFieldsProps) {
  const patch = (next: Partial<FpFilterRuleDraft>): void => {
    onChange({...draft, ...next});
  };

  return (
    <Stack gap={2}>
      <Field.Root>
        <Field.Label>Description contains (optional)</Field.Label>
        <Input
          value={draft.description}
          onChange={(event) => patch({description: event.target.value})}
          placeholder="netflix"
        />
      </Field.Root>
      <Field.Root>
        <Field.Label>Recipient contains (optional)</Field.Label>
        <Input
          value={draft.recipient}
          onChange={(event) => patch({recipient: event.target.value})}
          placeholder="HSBC"
        />
      </Field.Root>
      <Field.Root>
        <HStack gap={1}>
          <Field.Label>Amount (optional)</Field.Label>
          <AppInfoTooltip label={AMOUNT_SIGN_TOOLTIP} />
        </HStack>
        <NativeSelect.Root>
          <NativeSelect.Field
            value={draft.amountMode}
            onChange={(event) => patch({amountMode: event.target.value as FpFilterAmountMode})}
          >
            <option value="none">No amount condition</option>
            <option value="compare">Single comparison</option>
            <option value="range">Range (min and max)</option>
          </NativeSelect.Field>
        </NativeSelect.Root>
      </Field.Root>
      {draft.amountMode === 'compare' ? (
        <HStack align="flex-end" gap={2}>
          <Field.Root flex="1">
            <Field.Label>Operator</Field.Label>
            <NativeSelect.Root>
              <NativeSelect.Field
                value={draft.amountOperator}
                onChange={(event) => patch({amountOperator: event.target.value as FpAmountOperator})}
              >
                {Object.values(FpAmountOperator).map((op) => (
                  <option key={op} value={op}>
                    {fpAmountOperatorLabel(op)}
                  </option>
                ))}
              </NativeSelect.Field>
            </NativeSelect.Root>
          </Field.Root>
          <Field.Root flex="1">
            <Field.Label>Value</Field.Label>
            <Input
              type="number"
              value={draft.amount}
              onChange={(event) => patch({amount: event.target.value})}
              placeholder="-15.99"
            />
          </Field.Root>
        </HStack>
      ) : null}
      {draft.amountMode === 'range' ? (
        <Stack gap={2}>
          <HStack gap={1}>
            <Text fontSize="sm" fontWeight="medium">Range bounds</Text>
            <AppInfoTooltip label={AMOUNT_RANGE_TOOLTIP} />
          </HStack>
          <HStack align="flex-end" gap={2}>
            <Field.Root flex="1">
              <Field.Label>Minimum (inclusive ≥)</Field.Label>
              <Input
                type="number"
                value={draft.amountMin}
                onChange={(event) => patch({amountMin: event.target.value})}
                placeholder="-200"
              />
            </Field.Root>
            <Field.Root flex="1">
              <Field.Label>Maximum (inclusive ≤)</Field.Label>
              <Input
                type="number"
                value={draft.amountMax}
                onChange={(event) => patch({amountMax: event.target.value})}
                placeholder="-5"
              />
            </Field.Root>
          </HStack>
        </Stack>
      ) : null}
      <Text fontSize="sm" color="fg.muted">
        Fields in a filter are combined with AND. Description matches the ledger Description column
        only. Partial, case-insensitive contains.
      </Text>
    </Stack>
  );
}

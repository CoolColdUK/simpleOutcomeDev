'use client';

import {useState} from 'react';
import {
  Button,
  DialogBackdrop,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogPositioner,
  DialogRoot,
  DialogTitle,
  Field,
  HStack,
  NativeSelect,
  Stack,
  Switch,
  Table,
  Text,
} from '@chakra-ui/react';
import bulkUpdateDbFpTransactionCategory from '@/lib/api/db/bulkUpdateDbFpTransactionCategory';
import createDbFpFilter from '@/lib/api/db/createDbFpFilter';
import listDbFpTransactions from '@/lib/api/db/listDbFpTransactions';
import updateDbFpFilter from '@/lib/api/db/updateDbFpFilter';
import type {DbFpCategory} from '@/lib/api/db/mapDbFpCategory';
import type {DbFpFilter} from '@/lib/api/db/mapDbFpFilter';
import type {DbFpTransaction} from '@/lib/api/db/mapDbFpTransaction';
import formatFpMoney from '@/lib/fp/formatFpMoney';
import transactionsMatchingFpFilterRule from '@/lib/fp/transactionsMatchingFpFilterRule';
import FpFilterRuleFields from '@/components/fp/FpFilterRuleFields';
import {
  emptyFpFilterRuleDraft,
  formatFpFilterRuleDraft,
  fpFilterRuleDraftFromRule,
  fpFilterRuleDraftFromTransaction,
  type FpFilterRuleDraft,
} from '@/components/fp/fpFilterRuleDraft';

export interface FpFilterDialogProps {
  readonly open: boolean;
  readonly podId: string;
  readonly categories: readonly DbFpCategory[];
  readonly currency: string;
  readonly filter?: DbFpFilter;
  readonly seed?: DbFpTransaction;
  readonly canAssign: boolean;
  readonly onClose: () => void;
  readonly onSaved: () => void;
}

const MATCH_PREVIEW_LIMIT = 100;

export default function FpFilterDialog(props: FpFilterDialogProps) {
  if (!props.open) {
    return null;
  }
  return <FpFilterDialogBody key={props.filter?.id ?? props.seed?.id ?? 'new'} {...props} />;
}

function FpFilterDialogBody({
  open,
  podId,
  categories,
  currency,
  filter,
  seed,
  canAssign,
  onClose,
  onSaved,
}: FpFilterDialogProps) {
  const leaves = categories.filter((category) => !category.isGroup);
  const [categoryId, setCategoryId] = useState(filter?.categoryId ?? seed?.categoryId ?? '');
  const [draft, setDraft] = useState<FpFilterRuleDraft>(() => {
    if (filter !== undefined) {
      return fpFilterRuleDraftFromRule(filter.rule);
    }
    if (seed !== undefined) {
      return fpFilterRuleDraftFromTransaction(seed);
    }
    return emptyFpFilterRuleDraft();
  });
  const [assignMatches, setAssignMatches] = useState(false);
  const [matches, setMatches] = useState<readonly DbFpTransaction[] | undefined>(undefined);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const rule = formatFpFilterRuleDraft(draft);
  const categoryName = (id: string | undefined): string =>
    id === undefined ? 'Uncategorised' : (categories.find((category) => category.id === id)?.name ?? id);

  const changeDraft = (next: FpFilterRuleDraft): void => {
    setDraft(next);
    setMatches(undefined);
  };

  const dryRun = async (): Promise<void> => {
    if (rule === undefined) {
      return;
    }
    setRunning(true);
    setError('');
    try {
      const transactions = await listDbFpTransactions(podId, {archived: false});
      setMatches(transactionsMatchingFpFilterRule(transactions, rule));
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setRunning(false);
    }
  };

  const save = async (): Promise<void> => {
    if (rule === undefined || categoryId === '') {
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (filter === undefined) {
        await createDbFpFilter(podId, categoryId, rule);
      } else {
        await updateDbFpFilter(filter.id, {categoryId, rule});
      }
      if (assignMatches && canAssign) {
        const transactions = await listDbFpTransactions(podId, {archived: false});
        const found = transactionsMatchingFpFilterRule(transactions, rule);
        if (found.length > 0) {
          await bulkUpdateDbFpTransactionCategory(
            found.map((transaction) => transaction.id),
            categoryId,
          );
        }
      }
      onSaved();
      onClose();
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setSaving(false);
    }
  };

  const preview = matches === undefined ? [] : matches.slice(0, MATCH_PREVIEW_LIMIT);

  return (
    <DialogRoot open={open} onOpenChange={(event) => (!event.open ? onClose() : undefined)}>
      <DialogBackdrop />
      <DialogPositioner>
        <DialogContent maxW="720px">
          <DialogHeader>
            <DialogTitle>{filter === undefined ? 'New filter' : 'Edit filter'}</DialogTitle>
            <DialogCloseTrigger />
          </DialogHeader>
          <DialogBody>
            <Stack gap={3}>
              <Field.Root>
                <Field.Label>Category</Field.Label>
                <NativeSelect.Root>
                  <NativeSelect.Field
                    value={categoryId}
                    onChange={(event) => {
                      setCategoryId(event.target.value);
                      setMatches(undefined);
                    }}
                  >
                    <option value="">Choose a category</option>
                    {leaves.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </NativeSelect.Field>
                </NativeSelect.Root>
                <Field.HelperText>A matching transaction is assigned to this category.</Field.HelperText>
              </Field.Root>
              <FpFilterRuleFields draft={draft} onChange={changeDraft} />
              {rule !== undefined ? (
                <Text fontSize="sm" fontFamily="mono" wordBreak="break-all">
                  {rule}
                </Text>
              ) : null}
              <HStack>
                <Button size="sm" variant="outline" disabled={rule === undefined} loading={running} onClick={() => void dryRun()}>
                  Dry run
                </Button>
                {matches !== undefined ? (
                  <Text fontSize="sm" color="fg.muted">
                    {matches.length} matching transaction(s)
                  </Text>
                ) : null}
              </HStack>
              {matches !== undefined && matches.length === 0 ? (
                <Text fontSize="sm" color="fg.muted">No matching transactions.</Text>
              ) : null}
              {preview.length > 0 ? (
                <Stack gap={1} maxH="240px" overflowY="auto">
                  <Table.Root size="sm">
                    <Table.Header>
                      <Table.Row>
                        <Table.ColumnHeader>Date</Table.ColumnHeader>
                        <Table.ColumnHeader>Description</Table.ColumnHeader>
                        <Table.ColumnHeader>Amount</Table.ColumnHeader>
                        <Table.ColumnHeader>Category</Table.ColumnHeader>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {preview.map((transaction) => (
                        <Table.Row key={transaction.id}>
                          <Table.Cell whiteSpace="nowrap">{transaction.postedDate}</Table.Cell>
                          <Table.Cell>{transaction.description}</Table.Cell>
                          <Table.Cell whiteSpace="nowrap">{formatFpMoney(transaction.amount, currency)}</Table.Cell>
                          <Table.Cell>{categoryName(transaction.categoryId)}</Table.Cell>
                        </Table.Row>
                      ))}
                    </Table.Body>
                  </Table.Root>
                  {matches !== undefined && matches.length > preview.length ? (
                    <Text fontSize="sm" color="fg.muted">
                      Showing {preview.length} of {matches.length}.
                    </Text>
                  ) : null}
                </Stack>
              ) : null}
              {canAssign ? (
                <Switch.Root
                  checked={assignMatches}
                  onCheckedChange={(event) => setAssignMatches(event.checked)}
                >
                  <Switch.HiddenInput />
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                  <Switch.Label>Also assign matching transactions to this category</Switch.Label>
                </Switch.Root>
              ) : null}
              {error !== '' ? (
                <Text fontSize="sm" color="fg.error">{error}</Text>
              ) : null}
            </Stack>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              colorPalette="brand"
              loading={saving}
              disabled={rule === undefined || categoryId === ''}
              onClick={() => void save()}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogPositioner>
    </DialogRoot>
  );
}

'use client';

import {useMemo} from 'react';
import {Button, HStack, IconButton, Stack, Table, Text} from '@chakra-ui/react';
import {DeleteIcon, EditIcon} from '@so/component';
import AppIconTooltip from '@/components/app/AppIconTooltip';
import type {DbFpCategory} from '@/lib/api/db/mapDbFpCategory';
import type {DbFpFilter} from '@/lib/api/db/mapDbFpFilter';

export interface FpFilterPageProps {
  readonly filters: readonly DbFpFilter[];
  readonly categories: readonly DbFpCategory[];
  readonly canCreate: boolean;
  readonly canUpdate: boolean;
  readonly onAdd: () => void;
  readonly onEdit: (filter: DbFpFilter) => void;
  readonly onDelete: (filter: DbFpFilter) => void;
}

export default function FpFilterPage({
  filters,
  categories,
  canCreate,
  canUpdate,
  onAdd,
  onEdit,
  onDelete,
}: FpFilterPageProps) {
  const rows = useMemo(
    () =>
      [...filters].sort((left, right) => {
        const leftName = categories.find((category) => category.id === left.categoryId)?.name ?? '';
        const rightName = categories.find((category) => category.id === right.categoryId)?.name ?? '';
        return leftName.localeCompare(rightName) || left.rule.localeCompare(right.rule);
      }),
    [filters, categories],
  );
  const categoryName = (categoryId: string): string =>
    categories.find((category) => category.id === categoryId)?.name ?? 'Unknown category';

  return (
    <Stack gap={3}>
      <HStack justify="space-between">
        <Text fontWeight="medium">Filters</Text>
        {canCreate ? (
          <Button size="sm" colorPalette="brand" onClick={onAdd}>
            Add filter
          </Button>
        ) : null}
      </HStack>
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>Rule</Table.ColumnHeader>
            <Table.ColumnHeader>Category</Table.ColumnHeader>
            <Table.ColumnHeader />
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map((filter) => (
            <Table.Row key={filter.id}>
              <Table.Cell>
                <Text fontSize="sm" fontFamily="mono" wordBreak="break-all">
                  {filter.rule}
                </Text>
              </Table.Cell>
              <Table.Cell>{categoryName(filter.categoryId)}</Table.Cell>
              <Table.Cell>
                <HStack gap={1} justify="flex-end">
                  {canUpdate ? (
                    <AppIconTooltip label="Edit filter">
                      <IconButton aria-label="Edit filter" size="xs" variant="outline" onClick={() => onEdit(filter)}>
                        <EditIcon size={14} />
                      </IconButton>
                    </AppIconTooltip>
                  ) : null}
                  {canUpdate ? (
                    <AppIconTooltip label="Delete filter">
                      <IconButton
                        aria-label="Delete filter"
                        size="xs"
                        variant="outline"
                        onClick={() => onDelete(filter)}
                      >
                        <DeleteIcon size={14} />
                      </IconButton>
                    </AppIconTooltip>
                  ) : null}
                </HStack>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
      {filters.length === 0 ? (
        <Text color="fg.muted">No filters yet. A match assigns the transaction to the filter&apos;s category.</Text>
      ) : null}
    </Stack>
  );
}

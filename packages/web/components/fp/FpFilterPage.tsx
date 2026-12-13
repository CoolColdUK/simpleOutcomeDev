'use client';

import {useMemo, useState} from 'react';
import {Button, HStack, IconButton, NativeSelect, Stack, Table, Text} from '@chakra-ui/react';
import {DeleteIcon, EditIcon} from '@so/component';
import AppIconTooltip from '@/components/app/AppIconTooltip';
import FpCategoryCombobox from '@/components/fp/FpCategoryCombobox';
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

type FpFilterPageSize = 10 | 25 | 50 | 100 | 'all';

function parseFpFilterPageSize(value: string): FpFilterPageSize {
  if (value === 'all') {
    return 'all';
  }
  const size = Number(value);
  if (size === 10 || size === 50 || size === 100) {
    return size;
  }
  return 25;
}

function fpFilterPageCount(total: number, pageSize: FpFilterPageSize): number {
  if (pageSize === 'all') {
    return 1;
  }
  return Math.max(1, Math.ceil(total / pageSize));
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
  const [categoryId, setCategoryId] = useState('');
  const [pageSize, setPageSize] = useState<FpFilterPageSize>(25);
  const [page, setPage] = useState(1);
  const rows = useMemo(
    () =>
      [...filters].sort((left, right) => {
        const leftName = categories.find((category) => category.id === left.categoryId)?.name ?? '';
        const rightName = categories.find((category) => category.id === right.categoryId)?.name ?? '';
        return leftName.localeCompare(rightName) || left.rule.localeCompare(right.rule);
      }),
    [filters, categories],
  );
  const categoryOptions = useMemo(
    () => [
      {value: '', label: 'All categories'},
      ...categories
        .filter((category) => !category.isGroup)
        .map((category) => ({value: category.id, label: category.name})),
    ],
    [categories],
  );
  const filtered = useMemo(
    () => (categoryId === '' ? rows : rows.filter((filter) => filter.categoryId === categoryId)),
    [rows, categoryId],
  );
  const pageCount = fpFilterPageCount(filtered.length, pageSize);
  const currentPage = Math.min(page, pageCount);
  const visible = useMemo(() => {
    if (pageSize === 'all') {
      return filtered;
    }
    const startIndex = (currentPage - 1) * pageSize;
    return filtered.slice(startIndex, startIndex + pageSize);
  }, [filtered, currentPage, pageSize]);
  const categoryName = (id: string): string =>
    categories.find((category) => category.id === id)?.name ?? 'Unknown category';

  return (
    <Stack gap={3}>
      <HStack justify="space-between" align="center" flexWrap="wrap" gap={2}>
        <HStack gap={2} flexWrap="wrap">
          <Text fontWeight="medium">Filters</Text>
          <FpCategoryCombobox
            options={categoryOptions}
            value={categoryId}
            onValueChange={(next) => {
              setCategoryId(next);
              setPage(1);
            }}
            placeholder="All categories"
            ariaLabel="Filter by category"
            maxW="220px"
            size="sm"
          />
          <NativeSelect.Root maxW="140px" size="sm">
            <NativeSelect.Field
              aria-label="Filters per page"
              value={pageSize === 'all' ? 'all' : String(pageSize)}
              onChange={(event) => {
                setPageSize(parseFpFilterPageSize(event.target.value));
                setPage(1);
              }}
            >
              <option value="10">10 per page</option>
              <option value="25">25 per page</option>
              <option value="50">50 per page</option>
              <option value="100">100 per page</option>
              <option value="all">All</option>
            </NativeSelect.Field>
          </NativeSelect.Root>
          <Text fontSize="sm" color="fg.muted">
            {filtered.length} filter(s)
          </Text>
        </HStack>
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
          {visible.map((filter) => (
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
      {filters.length > 0 && filtered.length === 0 ? (
        <Text color="fg.muted">No filters for this category.</Text>
      ) : null}
      {pageSize !== 'all' && filtered.length > pageSize ? (
        <HStack gap={2}>
          <Button size="sm" variant="outline" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
            Previous
          </Button>
          <Text fontSize="sm">
            Page {currentPage} of {pageCount}
          </Text>
          <Button
            size="sm"
            variant="outline"
            disabled={currentPage >= pageCount}
            onClick={() => setPage(currentPage + 1)}
          >
            Next
          </Button>
        </HStack>
      ) : null}
    </Stack>
  );
}

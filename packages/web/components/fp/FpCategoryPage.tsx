'use client';

import {useMemo} from 'react';
import {Box, Button, HStack, IconButton, Stack, Table, Text} from '@chakra-ui/react';
import {DeleteIcon, EditIcon, EyeIcon, RefreshIcon, TargetIcon} from '@so/component';
import {buildFpCategoryDisplayRows, fpCategoryDirectionLabel} from '@so/model';
import AppIconTooltip from '@/components/app/AppIconTooltip';
import type {DbFpCategory} from '@/lib/api/db/mapDbFpCategory';

export interface FpCategoryPageProps {
  readonly categories: readonly DbFpCategory[];
  readonly canCreate: boolean;
  readonly canUpdate: boolean;
  readonly canDelete: boolean;
  readonly canRunRules: boolean;
  readonly categoryIdsWithRules: ReadonlySet<string>;
  readonly onAdd: () => void;
  readonly onEdit: (category: DbFpCategory) => void;
  readonly onDelete: (category: DbFpCategory) => void;
  readonly onRunRules: (category: DbFpCategory) => void;
  readonly onCheckMisassigned: (category: DbFpCategory) => void;
  readonly onViewTransactions: (category: DbFpCategory) => void;
}

export default function FpCategoryPage({
  categories,
  canCreate,
  canUpdate,
  canDelete,
  canRunRules,
  categoryIdsWithRules,
  onAdd,
  onEdit,
  onDelete,
  onRunRules,
  onCheckMisassigned,
  onViewTransactions,
}: FpCategoryPageProps) {
  const rows = useMemo(() => buildFpCategoryDisplayRows(categories), [categories]);

  return (
    <Stack gap={3}>
      <HStack justify="space-between">
        <Text fontWeight="medium">Categories</Text>
        {canCreate ? (
          <Button size="sm" colorPalette="brand" onClick={onAdd}>
            Add category
          </Button>
        ) : null}
      </HStack>
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>Name</Table.ColumnHeader>
            <Table.ColumnHeader>Direction</Table.ColumnHeader>
            <Table.ColumnHeader>Budget</Table.ColumnHeader>
            <Table.ColumnHeader />
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map(({category, isChild}) => (
            <Table.Row key={category.id} bg={isChild ? 'bg.muted' : undefined}>
              <Table.Cell>
                <Box pl={isChild ? 6 : 0}>
                  {category.name}
                  {category.isGroup ? ' (group)' : ''}
                  {category.favourite ? ' ★' : ''}
                </Box>
              </Table.Cell>
              <Table.Cell>
                {category.isGroup ? '—' : fpCategoryDirectionLabel(category.direction)}
              </Table.Cell>
              <Table.Cell>
                {category.isGroup || category.budgetAmount === undefined
                  ? '—'
                  : `${category.budgetAmount} ${category.budgetPeriod ?? ''}`}
              </Table.Cell>
              <Table.Cell>
                <HStack gap={1}>
                  {!category.isGroup ? (
                    <AppIconTooltip label={`View transactions in ${category.name}`}>
                      <IconButton
                        aria-label={`View transactions in ${category.name}`}
                        size="xs"
                        variant="outline"
                        onClick={() => onViewTransactions(category)}
                      >
                        <EyeIcon size={14} />
                      </IconButton>
                    </AppIconTooltip>
                  ) : null}
                  {canRunRules && !category.isGroup && categoryIdsWithRules.has(category.id) ? (
                    <>
                      <AppIconTooltip label={`Run rules for ${category.name}`}>
                        <IconButton
                          aria-label={`Run rules for ${category.name}`}
                          size="xs"
                          variant="outline"
                          onClick={() => onRunRules(category)}
                        >
                          <RefreshIcon size={14} />
                        </IconButton>
                      </AppIconTooltip>
                      <AppIconTooltip label={`Find transactions wrongly assigned from ${category.name}`}>
                        <IconButton
                          aria-label={`Find transactions wrongly assigned from ${category.name}`}
                          size="xs"
                          variant="outline"
                          onClick={() => onCheckMisassigned(category)}
                        >
                          <TargetIcon size={14} />
                        </IconButton>
                      </AppIconTooltip>
                    </>
                  ) : null}
                  {canUpdate ? (
                    <AppIconTooltip label={`Edit category ${category.name}`}>
                      <IconButton
                        aria-label={`Edit category ${category.name}`}
                        size="xs"
                        variant="outline"
                        onClick={() => onEdit(category)}
                      >
                        <EditIcon size={14} />
                      </IconButton>
                    </AppIconTooltip>
                  ) : null}
                  {canDelete ? (
                    <AppIconTooltip label={`Delete category ${category.name}`}>
                      <IconButton
                        aria-label={`Delete category ${category.name}`}
                        size="xs"
                        variant="outline"
                        onClick={() => onDelete(category)}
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
      {categories.length === 0 ? <Text color="fg.muted">No categories yet.</Text> : null}
    </Stack>
  );
}

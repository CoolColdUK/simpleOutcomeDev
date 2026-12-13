'use client';

import {useCallback, useEffect, useMemo, useState} from 'react';
import {Alert, HStack, Stack, Tabs, Text} from '@chakra-ui/react';
import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {
  fpCan,
  FpAction,
  fpDefaultPermission,
  FpResource,
  PodRole,
} from '@so/model';
import listDbFpAccounts from '@/lib/api/db/listDbFpAccounts';
import listDbFpTransactions from '@/lib/api/db/listDbFpTransactions';
import listDbFpParsers from '@/lib/api/db/listDbFpParsers';
import listDbFpImports from '@/lib/api/db/listDbFpImports';
import listDbFpImportFiles from '@/lib/api/db/listDbFpImportFiles';
import getDbFpSetting from '@/lib/api/db/getDbFpSetting';
import sumDbFpAccountBalance from '@/lib/api/db/sumDbFpAccountBalance';
import assignDbFpTransactionCategory from '@/lib/api/db/assignDbFpTransactionCategory';
import bulkUpdateDbFpTransactionCategory from '@/lib/api/db/bulkUpdateDbFpTransactionCategory';
import confirmDbFpTransactions from '@/lib/api/db/confirmDbFpTransactions';
import updateDbFpTransaction from '@/lib/api/db/updateDbFpTransaction';
import listDbFpCategories from '@/lib/api/db/listDbFpCategories';
import listDbFpFilters from '@/lib/api/db/listDbFpFilters';
import deleteDbFpFilter from '@/lib/api/db/deleteDbFpFilter';
import undoDbFpImport from '@/lib/api/db/undoDbFpImport';
import deleteDbFpAccount from '@/lib/api/db/deleteDbFpAccount';
import deleteDbFpCategory from '@/lib/api/db/deleteDbFpCategory';
import deleteDbFpParser from '@/lib/api/db/deleteDbFpParser';
import type {DbFpAccount} from '@/lib/api/db/mapDbFpAccount';
import type {DbFpCategory} from '@/lib/api/db/mapDbFpCategory';
import type {DbFpFilter} from '@/lib/api/db/mapDbFpFilter';
import type {DbFpTransaction} from '@/lib/api/db/mapDbFpTransaction';
import type {DbFpParser} from '@/lib/api/db/mapDbFpParser';
import type {DbFpImport} from '@/lib/api/db/mapDbFpImport';
import type {DbFpImportFile} from '@/lib/api/db/mapDbFpImportFile';
import type {DbFpSetting} from '@/lib/api/db/mapDbFpSetting';
import formatFpMoney from '@/lib/fp/formatFpMoney';
import dayjs from 'dayjs';
import fpDateRangeFromPreset, {type FpDatePreset, type FpDateRange} from '@/lib/fp/fpDateRangeFromPreset';
import FpAccountDialog from '@/components/fp/FpAccountDialog';
import FpCategoryDialog from '@/components/fp/FpCategoryDialog';
import FpTransactionDialog from '@/components/fp/FpTransactionDialog';
import FpParserDialog from '@/components/fp/FpParserDialog';
import FpImportDialog from '@/components/fp/FpImportDialog';
import FpSplitDialog from '@/components/fp/FpSplitDialog';
import FpLedgerPanel from '@/components/fp/FpLedgerPanel';
import FpAccountPage from '@/components/fp/FpAccountPage';
import FpCategoryPage from '@/components/fp/FpCategoryPage';
import FpFilterPage from '@/components/fp/FpFilterPage';
import FpFilterDialog from '@/components/fp/FpFilterDialog';
import FpParserPage from '@/components/fp/FpParserPage';
import FpImportPage from '@/components/fp/FpImportPage';
import FpAutoAssignPreviewDialog from '@/components/fp/FpAutoAssignPreviewDialog';
import {FP_CATEGORY_FILTER_ALL} from '@/lib/fp/fpCategoryFilter';
import fpRulesFromFilters from '@/lib/fp/fpRulesFromFilters';

export interface FinancialPlanningBoardProps {
  readonly podId: string;
  readonly userId: string;
  readonly podRole: PodRole | undefined;
  readonly isSpaceOwner: boolean;
}

const FP_FILTER_PARAMS = {
  period: 'fpPeriod',
  month: 'fpMonth',
  start: 'fpStart',
  end: 'fpEnd',
  account: 'fpAccount',
  category: 'fpCategory',
  archived: 'fpArchived',
  view: 'fpView',
} as const;

const DATE_PRESETS: readonly FpDatePreset[] = [
  'this_month',
  'last_month',
  'month',
  'last_30',
  'this_year',
  'custom',
  'all',
];

export default function FinancialPlanningBoard({
  podId,
  userId,
  podRole,
  isSpaceOwner,
}: FinancialPlanningBoardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = new URLSearchParams(searchParams.toString());
  const periodParam = query.get(FP_FILTER_PARAMS.period);
  const preset: FpDatePreset = DATE_PRESETS.includes(periodParam as FpDatePreset)
    ? (periodParam as FpDatePreset)
    : 'this_month';
  const customRange: FpDateRange = {
    month: query.get(FP_FILTER_PARAMS.month) ?? dayjs().format('YYYY-MM'),
    start: query.get(FP_FILTER_PARAMS.start) ?? dayjs().startOf('month').format('YYYY-MM-DD'),
    end: query.get(FP_FILTER_PARAMS.end) ?? dayjs().endOf('month').format('YYYY-MM-DD'),
  };
  const accountFilter = query.get(FP_FILTER_PARAMS.account) ?? '';
  const categoryFilter = query.get(FP_FILTER_PARAMS.category) ?? FP_CATEGORY_FILTER_ALL;
  const showArchived = query.get(FP_FILTER_PARAMS.archived) === '1';
  const ledgerView = query.get(FP_FILTER_PARAMS.view) === 'list' ? 'list' : 'report';

  const [accounts, setAccounts] = useState<readonly DbFpAccount[]>([]);
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [categories, setCategories] = useState<readonly DbFpCategory[]>([]);
  const [filters, setFilters] = useState<readonly DbFpFilter[]>([]);
  const [transactions, setTransactions] = useState<readonly DbFpTransaction[]>([]);
  const [parsers, setParsers] = useState<readonly DbFpParser[]>([]);
  const [imports, setImports] = useState<readonly DbFpImport[]>([]);
  const [importFiles, setImportFiles] = useState<readonly DbFpImportFile[]>([]);
  const [setting, setSetting] = useState<DbFpSetting | undefined>(undefined);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [section, setSection] = useState('ledger');
  const [accountOpen, setAccountOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<DbFpAccount | undefined>(undefined);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<DbFpCategory | undefined>(undefined);
  const [txOpen, setTxOpen] = useState(false);
  const [parserOpen, setParserOpen] = useState(false);
  const [editingParser, setEditingParser] = useState<DbFpParser | undefined>(undefined);
  const [importOpen, setImportOpen] = useState(false);
  const [splitId, setSplitId] = useState<string | undefined>(undefined);
  const [splitDate, setSplitDate] = useState<string | undefined>(undefined);
  const [autoAssignOpen, setAutoAssignOpen] = useState(false);
  const [autoAssignCategoryId, setAutoAssignCategoryId] = useState<string | undefined>(undefined);
  const [autoAssignMode, setAutoAssignMode] = useState<'uncategorised' | 'misassigned'>('uncategorised');
  const [refreshingCategories, setRefreshingCategories] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [editingFilter, setEditingFilter] = useState<DbFpFilter | undefined>(undefined);
  const [filterSeed, setFilterSeed] = useState<DbFpTransaction | undefined>(undefined);

  const updateLedgerUrl = useCallback(
    (updates: Readonly<Record<string, string | undefined>>): void => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === undefined || value === '') {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      });
      const queryString = next.toString();
      router.push(queryString === '' ? pathname : `${pathname}?${queryString}`, {scroll: false});
    },
    [pathname, router, searchParams],
  );

  const range = fpDateRangeFromPreset(preset, customRange);

  const handlePreset = (next: FpDatePreset): void => {
    updateLedgerUrl({
      [FP_FILTER_PARAMS.period]: next,
      ...(next === 'month' ? {[FP_FILTER_PARAMS.month]: customRange.month} : {}),
      ...(next === 'custom'
        ? {
            [FP_FILTER_PARAMS.start]: customRange.start,
            [FP_FILTER_PARAMS.end]: customRange.end,
          }
        : {}),
    });
  };

  const handleCustomRange = (next: FpDateRange): void => {
    updateLedgerUrl(
      preset === 'month'
        ? {[FP_FILTER_PARAMS.month]: next.month}
        : {
            [FP_FILTER_PARAMS.start]: next.start,
            [FP_FILTER_PARAMS.end]: next.end,
          },
    );
  };

  const openCategoryTransactions = (categoryId: string): void => {
    setSection('ledger');
    updateLedgerUrl({
      [FP_FILTER_PARAMS.period]: 'all',
      [FP_FILTER_PARAMS.account]: undefined,
      [FP_FILTER_PARAMS.category]: categoryId,
      [FP_FILTER_PARAMS.archived]: undefined,
      [FP_FILTER_PARAMS.view]: 'list',
    });
  };
  const permission = setting?.permission ?? fpDefaultPermission();
  const can = (resource: FpResource, action: FpAction) => fpCan(podRole, isSpaceOwner, permission, resource, action);

  const load = useCallback(async (): Promise<void> => {
    setError('');
    const [acc, cats, storedFilters, txs, pars, imps, files, set] = await Promise.all([
      listDbFpAccounts(podId),
      listDbFpCategories(podId),
      listDbFpFilters(podId),
      listDbFpTransactions(podId, {
        startDate: range.start,
        endDate: range.end,
        accountId: accountFilter === '' ? undefined : accountFilter,
        archived: showArchived,
      }),
      listDbFpParsers(podId),
      listDbFpImports(podId),
      listDbFpImportFiles(podId),
      getDbFpSetting(podId),
    ]);
    setAccounts(acc);
    setCategories(cats);
    setFilters(storedFilters);
    setTransactions(txs);
    setParsers(pars);
    setImports(imps);
    setImportFiles(files);
    setSetting(set);
    const next: Record<string, number> = {};
    await Promise.all(
      acc.map(async (a) => {
        next[a.id] = await sumDbFpAccountBalance(a.id);
      }),
    );
    setBalances(next);
  }, [
    podId,
    range.start,
    range.end,
    accountFilter,
    showArchived,
    setError,
    setAccounts,
    setCategories,
    setTransactions,
    setParsers,
    setImports,
    setImportFiles,
    setSetting,
    setFilters,
    setBalances,
  ]);

  const refreshCategories = useCallback((): void => {
    setRefreshingCategories(true);
    void listDbFpCategories(podId)
      .then(setCategories)
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => setRefreshingCategories(false));
  }, [podId, setRefreshingCategories, setCategories, setError]);

  useEffect(() => {
    void Promise.resolve()
      .then(() => load())
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : String(e));
      });
  }, [load]);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => Number(b.favourite) - Number(a.favourite) || a.sortOrder - b.sortOrder),
    [categories],
  );

  const categoryRules = useMemo(() => fpRulesFromFilters(sortedCategories, filters), [sortedCategories, filters]);
  const categoryIdsWithRules = useMemo(
    () => new Set(filters.map((filter) => filter.categoryId)),
    [filters],
  );

  const toggle = (id: string): void => {
    const next = new Set(selected);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelected(next);
  };

  const runOrError = (work: () => Promise<void>): void => {
    void work().catch((e: unknown) => {
      setError(e instanceof Error ? e.message : String(e));
    });
  };

  const currency = setting?.currency ?? 'GBP';
  const visibleAccounts = accounts.filter((a) => !a.archived);

  return (
    <Stack gap={4}>
      {error !== '' ? (
        <Alert.Root status="error">
          <Alert.Description>{error}</Alert.Description>
        </Alert.Root>
      ) : null}
      <HStack gap={3} flexWrap="wrap">
        {visibleAccounts.map((a) => (
          <Text key={a.id} fontSize="sm">
            {a.name}: {formatFpMoney(balances[a.id] ?? a.openingFund, currency)}
          </Text>
        ))}
      </HStack>
      <Tabs.Root
        value={section}
        onValueChange={(event) => setSection(event.value)}
        variant="line"
      >
        <Tabs.List>
          <Tabs.Trigger value="ledger">Ledger</Tabs.Trigger>
          <Tabs.Trigger value="accounts">Accounts</Tabs.Trigger>
          <Tabs.Trigger value="categories">Categories</Tabs.Trigger>
          <Tabs.Trigger value="filters">Filters</Tabs.Trigger>
          <Tabs.Trigger value="parsers">Parsers</Tabs.Trigger>
          <Tabs.Trigger value="imports">Imports</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="ledger">
          <FpLedgerPanel
            accounts={visibleAccounts}
            categories={sortedCategories}
            transactions={transactions}
            currency={currency}
            preset={preset}
            accountFilter={accountFilter}
            categoryFilter={categoryFilter}
            showArchived={showArchived}
            ledgerView={ledgerView}
            selected={selected}
            start={range.start}
            end={range.end}
            can={can}
            customRange={customRange}
            onPreset={handlePreset}
            onCustomRange={handleCustomRange}
            onAccountFilter={(accountId) =>
              updateLedgerUrl({[FP_FILTER_PARAMS.account]: accountId})
            }
            onCategoryFilter={(categoryId) =>
              updateLedgerUrl({[FP_FILTER_PARAMS.category]: categoryId})
            }
            onArchivedChange={(checked) =>
              updateLedgerUrl({[FP_FILTER_PARAMS.archived]: checked ? '1' : undefined})
            }
            onLedgerViewChange={(view) =>
              updateLedgerUrl({[FP_FILTER_PARAMS.view]: view})
            }
            onAddTransaction={() => setTxOpen(true)}
            onImport={() => setImportOpen(true)}
            onRerunRules={() => {
              setAutoAssignCategoryId(undefined);
              setAutoAssignMode('uncategorised');
              setAutoAssignOpen(true);
            }}
            onRefreshCategories={refreshCategories}
            refreshingCategories={refreshingCategories}
            onToggleRow={toggle}
            onAssign={(id) =>
              runOrError(() =>
                bulkUpdateDbFpTransactionCategory([...selected], id).then(() => {
                  setSelected(new Set());
                  return load();
                }),
              )
            }
            onAssignTransactionCategory={async (transactionId, categoryId) => {
              try {
                await assignDbFpTransactionCategory(transactionId, categoryId);
                await load();
              } catch (e: unknown) {
                setError(e instanceof Error ? e.message : String(e));
                throw e;
              }
            }}
            onConfirm={() =>
              runOrError(() =>
                confirmDbFpTransactions([...selected]).then(() => {
                  setSelected(new Set());
                  return load();
                }),
              )
            }
            onArchive={(id) => runOrError(() => updateDbFpTransaction(id, {archived: !showArchived}).then(() => load()))}
            onSplit={(id, date) => {
              setSplitId(id);
              setSplitDate(date);
            }}
            categoryRules={categoryRules}
            canCreateFilter={can(FpResource.CATEGORY, FpAction.CREATE)}
            onCreateFilter={(transaction) => {
              setEditingFilter(undefined);
              setFilterSeed(transaction);
              setFilterOpen(true);
            }}
          />
        </Tabs.Content>
        <Tabs.Content value="accounts">
          <FpAccountPage
            accounts={accounts}
            balances={balances}
            currency={currency}
            canCreate={can(FpResource.ACCOUNT, FpAction.CREATE)}
            canUpdate={can(FpResource.ACCOUNT, FpAction.UPDATE)}
            canDelete={can(FpResource.ACCOUNT, FpAction.DELETE)}
            onAdd={() => {
              setEditingAccount(undefined);
              setAccountOpen(true);
            }}
            onEdit={(account) => {
              setEditingAccount(account);
              setAccountOpen(true);
            }}
            onDelete={(account) => {
              if (window.confirm(`Delete account “${account.name}”? This fails if it still has transactions.`)) {
                runOrError(() => deleteDbFpAccount(account.id).then(() => load()));
              }
            }}
          />
        </Tabs.Content>
        <Tabs.Content value="categories">
          <FpCategoryPage
            categories={sortedCategories}
            canCreate={can(FpResource.CATEGORY, FpAction.CREATE)}
            canUpdate={can(FpResource.CATEGORY, FpAction.UPDATE)}
            canDelete={can(FpResource.CATEGORY, FpAction.DELETE)}
            canRunRules={can(FpResource.TRANSACTION, FpAction.UPDATE)}
            categoryIdsWithRules={categoryIdsWithRules}
            onAdd={() => {
              setEditingCategory(undefined);
              setCategoryOpen(true);
            }}
            onEdit={(category) => {
              setEditingCategory(category);
              setCategoryOpen(true);
            }}
            onDelete={(category) => {
              if (window.confirm(`Delete category “${category.name}”? Transactions become uncategorised.`)) {
                runOrError(() => deleteDbFpCategory(category.id).then(() => load()));
              }
            }}
            onRunRules={(category) => {
              setAutoAssignCategoryId(category.id);
              setAutoAssignMode('uncategorised');
              setAutoAssignOpen(true);
            }}
            onCheckMisassigned={(category) => {
              setAutoAssignCategoryId(category.id);
              setAutoAssignMode('misassigned');
              setAutoAssignOpen(true);
            }}
            onViewTransactions={(category) => openCategoryTransactions(category.id)}
          />
        </Tabs.Content>
        <Tabs.Content value="filters">
          <FpFilterPage
            filters={filters}
            categories={sortedCategories}
            canCreate={can(FpResource.CATEGORY, FpAction.CREATE)}
            canUpdate={can(FpResource.CATEGORY, FpAction.UPDATE)}
            onAdd={() => {
              setEditingFilter(undefined);
              setFilterSeed(undefined);
              setFilterOpen(true);
            }}
            onEdit={(filter) => {
              setEditingFilter(filter);
              setFilterSeed(undefined);
              setFilterOpen(true);
            }}
            onDelete={(filter) => {
              if (window.confirm('Delete this filter?')) {
                runOrError(() => deleteDbFpFilter(filter.id).then(() => load()));
              }
            }}
          />
        </Tabs.Content>
        <Tabs.Content value="parsers">
          <FpParserPage
            parsers={parsers}
            canCreate={can(FpResource.PARSER, FpAction.CREATE)}
            canUpdate={can(FpResource.PARSER, FpAction.UPDATE)}
            canDelete={can(FpResource.PARSER, FpAction.DELETE)}
            onAdd={() => {
              setEditingParser(undefined);
              setParserOpen(true);
            }}
            onEdit={(parser) => {
              setEditingParser(parser);
              setParserOpen(true);
            }}
            onDelete={(parser) => {
              if (window.confirm(`Delete parser “${parser.name}”?`)) {
                runOrError(() => deleteDbFpParser(parser.id).then(() => load()));
              }
            }}
          />
        </Tabs.Content>
        <Tabs.Content value="imports">
          <FpImportPage
            imports={imports}
            files={importFiles}
            accounts={accounts}
            parsers={parsers}
            canCreate={can(FpResource.IMPORT, FpAction.CREATE)}
            canUndo={can(FpResource.IMPORT, FpAction.DELETE)}
            onImport={() => setImportOpen(true)}
            onUndo={(imp) => {
              if (window.confirm('Undo this import and delete its transactions?')) {
                runOrError(() => undoDbFpImport(imp.id).then(() => load()));
              }
            }}
          />
        </Tabs.Content>
      </Tabs.Root>
      <FpAccountDialog
        open={accountOpen}
        podId={podId}
        account={editingAccount}
        onClose={() => {
          setAccountOpen(false);
          setEditingAccount(undefined);
        }}
        onSaved={() => void load()}
      />
      <FpCategoryDialog
        open={categoryOpen}
        podId={podId}
        category={editingCategory}
        categories={sortedCategories}
        onClose={() => {
          setCategoryOpen(false);
          setEditingCategory(undefined);
        }}
        onSaved={() => void load()}
      />
      <FpFilterDialog
        open={filterOpen}
        podId={podId}
        categories={sortedCategories}
        currency={currency}
        filter={editingFilter}
        seed={filterSeed}
        canAssign={can(FpResource.TRANSACTION, FpAction.UPDATE)}
        onClose={() => {
          setFilterOpen(false);
          setEditingFilter(undefined);
          setFilterSeed(undefined);
        }}
        onSaved={() => void load()}
      />
      <FpTransactionDialog
        open={txOpen}
        podId={podId}
        userId={userId}
        accounts={visibleAccounts}
        categories={sortedCategories}
        onClose={() => setTxOpen(false)}
        onSaved={() => void load()}
      />
      <FpParserDialog
        open={parserOpen}
        podId={podId}
        parser={editingParser}
        onClose={() => {
          setParserOpen(false);
          setEditingParser(undefined);
        }}
        onSaved={() => void load()}
      />
      <FpImportDialog
        open={importOpen}
        podId={podId}
        accounts={visibleAccounts}
        parsers={parsers}
        onClose={() => setImportOpen(false)}
        onSaved={() => void load()}
      />
      <FpSplitDialog
        open={splitId !== undefined}
        parentId={splitId}
        parentDate={splitDate}
        userId={userId}
        onClose={() => setSplitId(undefined)}
        onSaved={() => void load()}
      />
      <FpAutoAssignPreviewDialog
        open={autoAssignOpen}
        podId={podId}
        categoryId={autoAssignCategoryId}
        mode={autoAssignMode}
        accounts={visibleAccounts}
        categories={sortedCategories}
        currency={currency}
        onClose={() => {
          setAutoAssignOpen(false);
          setAutoAssignCategoryId(undefined);
        }}
        onApplied={() => {
          setAutoAssignOpen(false);
          setAutoAssignCategoryId(undefined);
          void load();
        }}
      />
    </Stack>
  );
}

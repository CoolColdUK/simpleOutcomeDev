import getSupabaseBrowserClient from '@/lib/supabase/getSupabaseBrowserClient';
import throwIfSupabaseError from '@/lib/api/db/throwIfSupabaseError';
import {mapDbFpTransaction, type DbFpTransaction} from '@/lib/api/db/mapDbFpTransaction';

const PAGE_SIZE = 500;

export default async function listDbFpTransactions(
  podId: string,
  options?: {
    readonly startDate?: string;
    readonly endDate?: string;
    readonly accountId?: string;
    readonly archived?: boolean;
    readonly onlyUncategorised?: boolean;
    readonly excludeCategoryId?: string;
  },
): Promise<readonly DbFpTransaction[]> {
  const supabase = getSupabaseBrowserClient();
  const transactions: DbFpTransaction[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    let query = supabase
      .from('fp_transaction')
      .select(
        'id, pod_id, account_id, posted_date, posted_time, amount, description, recipient, notes, external_id, category_id, confirmed, parser_id, import_id, archived, parent_id, split_portion_count, split_recurrence, created_by',
      )
      .eq('pod_id', podId)
      .order('posted_date', {ascending: false})
      .order('id', {ascending: true});
    if (options?.startDate !== undefined) {
      query = query.gte('posted_date', options.startDate);
    }
    if (options?.endDate !== undefined) {
      query = query.lte('posted_date', options.endDate);
    }
    if (options?.accountId !== undefined) {
      query = query.eq('account_id', options.accountId);
    }
    if (options?.archived !== undefined) {
      query = query.eq('archived', options.archived);
    }
    if (options?.onlyUncategorised === true) {
      query = query.is('category_id', null);
    }
    if (options?.excludeCategoryId !== undefined) {
      query = query.not('category_id', 'is', null).neq('category_id', options.excludeCategoryId);
    }
    const {data, error} = await query.range(offset, offset + PAGE_SIZE - 1);
    throwIfSupabaseError(error);
    const page = (data ?? []).map(mapDbFpTransaction);
    transactions.push(...page);
    if (page.length < PAGE_SIZE) {
      return transactions;
    }
  }
}

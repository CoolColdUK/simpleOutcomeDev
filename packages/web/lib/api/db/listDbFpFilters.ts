import getSupabaseBrowserClient from '@/lib/supabase/getSupabaseBrowserClient';
import throwIfSupabaseError from '@/lib/api/db/throwIfSupabaseError';
import {mapDbFpFilter, type DbFpFilter} from '@/lib/api/db/mapDbFpFilter';

export default async function listDbFpFilters(podId: string): Promise<readonly DbFpFilter[]> {
  const supabase = getSupabaseBrowserClient();
  const {data, error} = await supabase
    .from('fp_filter')
    .select('id, pod_id, category_id, rule, sort_order')
    .eq('pod_id', podId)
    .order('sort_order', {ascending: true})
    .order('created_at', {ascending: true});
  throwIfSupabaseError(error);
  return (data ?? []).map(mapDbFpFilter);
}

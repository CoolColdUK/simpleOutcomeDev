import getSupabaseBrowserClient from '@/lib/supabase/getSupabaseBrowserClient';
import throwIfSupabaseError from '@/lib/api/db/throwIfSupabaseError';

export default async function createDbFpFilter(
  podId: string,
  categoryId: string,
  rule: string,
): Promise<string> {
  const supabase = getSupabaseBrowserClient();
  const {data, error} = await supabase
    .from('fp_filter')
    .insert({
      pod_id: podId,
      category_id: categoryId,
      rule,
    })
    .select('id')
    .single();
  throwIfSupabaseError(error);
  if (data === undefined || data === null) {
    throw new Error('create filter returned no id');
  }
  return data.id;
}

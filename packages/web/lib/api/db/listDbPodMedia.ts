import {FeatureKind} from '@so/model';
import getSupabaseBrowserClient from '@/lib/supabase/getSupabaseBrowserClient';
import throwIfSupabaseError from '@/lib/api/db/throwIfSupabaseError';
import listDbTodoCards from '@/lib/api/db/listDbTodoCards';
import listDbTodoColumns from '@/lib/api/db/listDbTodoColumns';
import loadDbBookWorkspace from '@/lib/api/db/book/loadDbBookWorkspace';
import collectTodoPodMedia from '@/lib/pod/collectTodoPodMedia';
import collectBookPodMedia from '@/lib/pod/collectBookPodMedia';
import collectTripPodMedia, {tripTransportMediaLabel} from '@/lib/pod/collectTripPodMedia';
import type {PodMediaItem} from '@/lib/pod/podMediaTypes';

async function listTodoPodMedia(podId: string): Promise<readonly PodMediaItem[]> {
  const supabase = getSupabaseBrowserClient();
  const [cards, columns, comments] = await Promise.all([
    listDbTodoCards(podId),
    listDbTodoColumns(podId),
    supabase.from('todo_card_comment').select('card_id, body').eq('pod_id', podId),
  ]);
  throwIfSupabaseError(comments.error);
  const columnTitleById = Object.fromEntries(columns.map((column) => [column.id, column.title]));
  return collectTodoPodMedia(
    cards.map((card) => ({
      id: card.id,
      title: card.title,
      description: card.description,
      iconPath: card.iconPath,
      columnTitle: card.columnId === undefined ? undefined : (columnTitleById[card.columnId] ?? 'List'),
    })),
    (comments.data ?? []).map((row) => ({cardId: row.card_id, body: row.body})),
  );
}

async function listBookPodMedia(podId: string): Promise<readonly PodMediaItem[]> {
  const workspace = await loadDbBookWorkspace(podId);
  if (workspace === undefined) {
    return [];
  }
  return collectBookPodMedia(workspace);
}

async function namesById(ids: readonly string[], load: (ids: readonly string[]) => Promise<Readonly<Record<string, string>>>) {
  if (ids.length === 0) {
    return {};
  }
  return load(ids);
}

async function destinationNames(ids: readonly string[]): Promise<Readonly<Record<string, string>>> {
  const supabase = getSupabaseBrowserClient();
  const {data, error} = await supabase.from('tp_destination').select('id, name').in('id', [...ids]);
  throwIfSupabaseError(error);
  return Object.fromEntries((data ?? []).map((row) => [row.id, row.name]));
}

async function transportLabels(ids: readonly string[]): Promise<Readonly<Record<string, string>>> {
  const supabase = getSupabaseBrowserClient();
  const {data, error} = await supabase
    .from('tp_transport')
    .select('id, mode, from_place, to_place, booking_ref')
    .in('id', [...ids]);
  throwIfSupabaseError(error);
  return Object.fromEntries(
    (data ?? []).map((row) => [
      row.id,
      tripTransportMediaLabel({
        mode: row.mode,
        fromPlace: row.from_place ?? undefined,
        toPlace: row.to_place ?? undefined,
        bookingRef: row.booking_ref ?? undefined,
      }),
    ]),
  );
}

async function listTripPodMedia(podId: string): Promise<readonly PodMediaItem[]> {
  const supabase = getSupabaseBrowserClient();
  const attachments = await supabase
    .from('tp_attachment')
    .select('storage_path, file_name, mime_type, transport_id, destination_id')
    .eq('pod_id', podId)
    .order('created_at', {ascending: false});
  throwIfSupabaseError(attachments.error);
  const rows = attachments.data ?? [];
  const destinationIds = [...new Set(rows.flatMap((row) => (row.destination_id === null ? [] : [row.destination_id])))];
  const transportIds = [...new Set(rows.flatMap((row) => (row.transport_id === null ? [] : [row.transport_id])))];
  const [destinationNameById, transportLabelById] = await Promise.all([
    namesById(destinationIds, destinationNames),
    namesById(transportIds, transportLabels),
  ]);
  return collectTripPodMedia(
    rows.map((row) => ({
      storagePath: row.storage_path,
      fileName: row.file_name,
      mimeType: row.mime_type,
      transportId: row.transport_id ?? undefined,
      destinationId: row.destination_id ?? undefined,
    })),
    destinationNameById,
    transportLabelById,
  );
}

export default async function listDbPodMedia(podId: string, feature: FeatureKind): Promise<readonly PodMediaItem[]> {
  if (feature === FeatureKind.TODO_LIST) {
    return listTodoPodMedia(podId);
  }
  if (feature === FeatureKind.BOOK) {
    return listBookPodMedia(podId);
  }
  if (feature === FeatureKind.TRIP_PLANNING) {
    return listTripPodMedia(podId);
  }
  return [];
}

import {bookOutlineListLabel} from '@so/model';
import type {DbBookWorkspace} from '@/lib/api/db/book/loadDbBookWorkspace';
import {
  appendPodMediaLinks,
  markdownMediaAdditions,
  podMediaLabel,
  type PodMediaAddition,
  type PodMediaItem,
} from '@/lib/pod/podMediaTypes';

function coverAdditions(workspace: DbBookWorkspace): readonly PodMediaAddition[] {
  const path = workspace.book.coverStoragePath;
  if (path === undefined) {
    return [];
  }
  return [{storagePath: path, link: {label: podMediaLabel(workspace.book.subtitle, 'Book'), usage: 'Cover'}}];
}

export default function collectBookPodMedia(workspace: DbBookWorkspace): readonly PodMediaItem[] {
  const outline = workspace.outline.flatMap((entry) => {
    const label = bookOutlineListLabel(entry.kind, entry.title, entry.chapterNumber, entry.noteNumber);
    const chapter =
      entry.chapterImageStoragePath === undefined
        ? []
        : [{storagePath: entry.chapterImageStoragePath, link: {label, usage: 'Chapter image'}}];
    return [
      ...chapter,
      ...markdownMediaAdditions(entry.summaryMd, label, 'In text'),
      ...markdownMediaAdditions(entry.contentMd, label, 'In text'),
    ];
  });
  const assets = workspace.assets.flatMap((asset) => {
    const label = podMediaLabel(asset.name, 'Untitled asset');
    const gallery = asset.images.map((image) => ({
      storagePath: image.storagePath,
      link: {label, usage: 'Gallery'},
    }));
    return [...gallery, ...markdownMediaAdditions(asset.descriptionMd, label, 'In text')];
  });
  return appendPodMediaLinks(
    [],
    [
      ...coverAdditions(workspace),
      ...markdownMediaAdditions(workspace.book.summaryMd, 'Summary', 'In text'),
      ...outline,
      ...assets,
    ],
  );
}

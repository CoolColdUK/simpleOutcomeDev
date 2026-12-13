import {extractSoImageObjectPathsFromBody} from '@so/model';

export interface PodMediaLink {
  readonly label: string;
  readonly usage: string;
}

export interface PodMediaItem {
  readonly storagePath: string;
  readonly fileName: string;
  readonly mimeType: string | undefined;
  readonly links: readonly PodMediaLink[];
}

export interface PodMediaAddition {
  readonly storagePath: string;
  readonly fileName?: string;
  readonly mimeType?: string;
  readonly link: PodMediaLink;
}

const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.gif'] as const;

export function podMediaLabel(value: string, fallback: string): string {
  const trimmed = value.trim();
  return trimmed === '' ? fallback : trimmed;
}

export function podMediaIsImage(item: Pick<PodMediaItem, 'mimeType' | 'storagePath'>): boolean {
  const mime = item.mimeType?.toLowerCase() ?? '';
  if (mime.startsWith('image/')) {
    return true;
  }
  const path = item.storagePath.toLowerCase();
  return IMAGE_EXTENSIONS.some((ext) => path.endsWith(ext));
}

export function podMediaExtension(storagePath: string): string {
  const base = storagePath.split('/').pop() ?? storagePath;
  const dot = base.lastIndexOf('.');
  if (dot <= 0 || dot === base.length - 1) {
    return 'FILE';
  }
  return base.slice(dot + 1).toUpperCase();
}

export function markdownMediaAdditions(body: string, label: string, usage: string): readonly PodMediaAddition[] {
  return extractSoImageObjectPathsFromBody(body).map((storagePath) => ({
    storagePath,
    link: {label, usage},
  }));
}

function storageFileName(storagePath: string): string {
  const base = storagePath.split('/').pop();
  return base === undefined || base === '' ? storagePath : base;
}

function chosenFileName(storagePath: string, fileName: string | undefined): string {
  const trimmed = fileName?.trim() ?? '';
  return trimmed === '' ? storageFileName(storagePath) : trimmed;
}

function sameLink(left: PodMediaLink, right: PodMediaLink): boolean {
  return left.label === right.label && left.usage === right.usage;
}

function withAddition(item: PodMediaItem, addition: PodMediaAddition): PodMediaItem {
  const mimeType = item.mimeType ?? addition.mimeType;
  if (item.links.some((link) => sameLink(link, addition.link))) {
    return mimeType === item.mimeType ? item : {...item, mimeType};
  }
  return {
    ...item,
    mimeType,
    links: [...item.links, addition.link],
  };
}

export function appendPodMediaLinks(
  items: readonly PodMediaItem[],
  additions: readonly PodMediaAddition[],
): readonly PodMediaItem[] {
  return additions.reduce<readonly PodMediaItem[]>((acc, addition) => {
    const path = addition.storagePath.trim();
    if (path === '') {
      return acc;
    }
    const index = acc.findIndex((item) => item.storagePath === path);
    if (index < 0) {
      return [
        ...acc,
        {
          storagePath: path,
          fileName: chosenFileName(path, addition.fileName),
          mimeType: addition.mimeType,
          links: [addition.link],
        },
      ];
    }
    return acc.map((item, itemIndex) => (itemIndex === index ? withAddition(item, addition) : item));
  }, items);
}

import {
  appendPodMediaLinks,
  markdownMediaAdditions,
  podMediaLabel,
  type PodMediaAddition,
  type PodMediaItem,
} from '@/lib/pod/podMediaTypes';

export interface TodoPodMediaCard {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly iconPath: string | undefined;
  readonly columnTitle: string | undefined;
}

export interface TodoPodMediaComment {
  readonly cardId: string;
  readonly body: string;
}

function todoCardLabel(card: TodoPodMediaCard): string {
  const title = podMediaLabel(card.title, 'Untitled card');
  if (card.columnTitle === undefined) {
    return `Archived · ${title}`;
  }
  return `${podMediaLabel(card.columnTitle, 'List')} · ${title}`;
}

function iconAddition(card: TodoPodMediaCard, label: string): readonly PodMediaAddition[] {
  if (card.iconPath === undefined) {
    return [];
  }
  return [{storagePath: card.iconPath, link: {label, usage: 'Card icon'}}];
}

export default function collectTodoPodMedia(
  cards: readonly TodoPodMediaCard[],
  comments: readonly TodoPodMediaComment[],
): readonly PodMediaItem[] {
  const labelByCardId = Object.fromEntries(cards.map((card) => [card.id, todoCardLabel(card)]));
  const fromCards = cards.flatMap((card) => {
    const label = labelByCardId[card.id] ?? todoCardLabel(card);
    return [...iconAddition(card, label), ...markdownMediaAdditions(card.description, label, 'In description')];
  });
  const fromComments = comments.flatMap((comment) =>
    markdownMediaAdditions(comment.body, labelByCardId[comment.cardId] ?? 'Untitled card', 'In comment'),
  );
  return appendPodMediaLinks([], [...fromCards, ...fromComments]);
}

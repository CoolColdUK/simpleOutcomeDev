import {appendPodMediaLinks, podMediaLabel, type PodMediaAddition, type PodMediaItem} from '@/lib/pod/podMediaTypes';

export interface TripPodMediaAttachment {
  readonly storagePath: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly transportId: string | undefined;
  readonly destinationId: string | undefined;
}

export interface TripTransportMediaLabelInput {
  readonly mode: string;
  readonly fromPlace: string | undefined;
  readonly toPlace: string | undefined;
  readonly bookingRef: string | undefined;
}

export function tripTransportMediaLabel(input: TripTransportMediaLabelInput): string {
  const route = [input.fromPlace, input.toPlace]
    .map((place) => place?.trim() ?? '')
    .filter((place) => place !== '')
    .join(' → ');
  if (route !== '') {
    return `${input.mode} · ${route}`;
  }
  const ref = input.bookingRef?.trim() ?? '';
  if (ref !== '') {
    return `${input.mode} · ${ref}`;
  }
  return input.mode;
}

function attachmentAddition(attachment: TripPodMediaAttachment, label: string, usage: string): PodMediaAddition {
  return {
    storagePath: attachment.storagePath,
    fileName: attachment.fileName,
    mimeType: attachment.mimeType,
    link: {label, usage},
  };
}

function linkedAdditions(
  attachment: TripPodMediaAttachment,
  destinationNameById: Readonly<Record<string, string>>,
  transportLabelById: Readonly<Record<string, string>>,
): readonly PodMediaAddition[] {
  const destination =
    attachment.destinationId === undefined
      ? undefined
      : podMediaLabel(destinationNameById[attachment.destinationId] ?? '', 'Destination');
  const transport = attachment.transportId === undefined ? undefined : transportLabelById[attachment.transportId];
  const links = [
    ...(destination === undefined ? [] : [attachmentAddition(attachment, destination, 'Destination')]),
    ...(transport === undefined || transport.trim() === ''
      ? []
      : [attachmentAddition(attachment, transport, 'Transport')]),
  ];
  if (links.length > 0) {
    return links;
  }
  return [attachmentAddition(attachment, podMediaLabel(attachment.fileName, 'Attachment'), 'Attachment')];
}

export default function collectTripPodMedia(
  attachments: readonly TripPodMediaAttachment[],
  destinationNameById: Readonly<Record<string, string>>,
  transportLabelById: Readonly<Record<string, string>>,
): readonly PodMediaItem[] {
  return appendPodMediaLinks(
    [],
    attachments.flatMap((attachment) => linkedAdditions(attachment, destinationNameById, transportLabelById)),
  );
}

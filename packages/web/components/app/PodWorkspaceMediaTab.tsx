'use client';

import {useEffect, useState} from 'react';
import {Alert, Box, Center, Image, Link, SimpleGrid, Spinner, Stack, Text} from '@chakra-ui/react';
import type {FeatureKind} from '@so/model';
import listDbPodMedia from '@/lib/api/db/listDbPodMedia';
import {getStorageBookSignedUrls} from '@/lib/api/storage/storageBookSignedUrlCache';
import {podMediaExtension, podMediaIsImage, type PodMediaItem} from '@/lib/pod/podMediaTypes';

export interface PodWorkspaceMediaTabProps {
  readonly podId: string;
  readonly feature: FeatureKind;
}

function PodWorkspaceMediaPreview({item, url}: {readonly item: PodMediaItem; readonly url: string | undefined}) {
  const frame =
    podMediaIsImage(item) && url !== undefined ? (
      <Image src={url} alt={item.fileName} w="full" h="140px" objectFit="cover" />
    ) : (
      <Center h="140px" bg="bg.muted">
        <Text fontSize="sm" color="fg.muted">
          {podMediaExtension(item.fileName)}
        </Text>
      </Center>
    );
  if (url === undefined) {
    return frame;
  }
  return (
    <Link href={url} target="_blank" rel="noreferrer" aria-label={item.fileName} display="block">
      {frame}
    </Link>
  );
}

function PodWorkspaceMediaCard({item, url}: {readonly item: PodMediaItem; readonly url: string | undefined}) {
  return (
    <Box borderWidth="1px" borderRadius="md" overflow="hidden">
      <PodWorkspaceMediaPreview item={item} url={url} />
      <Stack p={3} gap={1}>
        <Text fontSize="sm" fontWeight="medium" lineClamp={2} title={item.fileName}>
          {item.fileName}
        </Text>
        {item.links.map((link) => (
          <Text key={`${link.usage}:${link.label}`} fontSize="xs" color="fg.muted">
            {link.label} · {link.usage}
          </Text>
        ))}
      </Stack>
    </Box>
  );
}

export default function PodWorkspaceMediaTab({podId, feature}: PodWorkspaceMediaTabProps) {
  const [items, setItems] = useState<readonly PodMediaItem[] | undefined>(undefined);
  const [urls, setUrls] = useState<Readonly<Record<string, string>>>({});
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    void listDbPodMedia(podId, feature)
      .then(async (next) => {
        if (cancelled) {
          return;
        }
        setItems(next);
        const signed = await getStorageBookSignedUrls(next.map((item) => item.storagePath)).catch(() => ({}));
        if (!cancelled) {
          setUrls(signed);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
          setItems([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [podId, feature]);

  if (items === undefined) {
    return (
      <Center minH="160px">
        <Spinner />
      </Center>
    );
  }

  return (
    <Stack gap={4}>
      {error !== '' ? (
        <Alert.Root status="error">
          <Alert.Description>{error}</Alert.Description>
        </Alert.Root>
      ) : null}
      {items.length === 0 ? (
        <Text color="fg.muted">No media in this pod.</Text>
      ) : (
        <SimpleGrid columns={{base: 1, sm: 2, lg: 3}} gap={3}>
          {items.map((item) => (
            <PodWorkspaceMediaCard key={item.storagePath} item={item} url={urls[item.storagePath]} />
          ))}
        </SimpleGrid>
      )}
    </Stack>
  );
}

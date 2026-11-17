import {nextSiteAssetName, siteAssetPendingDescription} from '@so/model';
import {NextResponse} from 'next/server';
import {assetOwnerDenied, requireAssetOwner} from '@/lib/admin/assetOwner';
import {createStorageSiteAsset, listDbSiteAssets, updateDbSiteAsset, type SiteAssetRecord} from '@/lib/admin/siteAssetAccess';

interface UploadBatch {
  readonly assets: readonly SiteAssetRecord[];
  readonly errors: readonly string[];
  readonly taken: readonly string[];
}

async function uploadFiles(ownerId: string, visibility: string, files: readonly File[], taken: readonly string[]): Promise<UploadBatch> {
  const [file, ...rest] = files;
  if (file === undefined) {
    return {assets: [], errors: [], taken};
  }
  const uploaded = await uploadOne(ownerId, visibility, file, taken);
  const later = await uploadFiles(ownerId, visibility, rest, uploaded.taken);
  return {
    assets: [...uploaded.assets, ...later.assets],
    errors: [...uploaded.errors, ...later.errors],
    taken: later.taken,
  };
}

async function uploadOne(ownerId: string, visibility: string, file: File, taken: readonly string[]): Promise<UploadBatch> {
  try {
    const asset = await createStorageSiteAsset({
      ownerId,
      name: nextSiteAssetName(file.name, taken),
      description: siteAssetPendingDescription(file.name),
      visibility,
      bytes: new Uint8Array(await file.arrayBuffer()),
    });
    return {assets: [asset], errors: [], taken: [...taken, asset.name]};
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not upload';
    return {assets: [], errors: [`${file.name}: ${message}`], taken};
  }
}

export async function GET(request: Request): Promise<Response> {
  const auth = await requireAssetOwner(new URL(request.url).searchParams.get('ownerId'));
  if (assetOwnerDenied(auth)) {
    return auth;
  }
  try {
    const assets = await listDbSiteAssets(auth.ownerId);
    return NextResponse.json({assets, ownerId: auth.ownerId});
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not list assets';
    return NextResponse.json({error: message}, {status: 400});
  }
}

export async function POST(request: Request): Promise<Response> {
  const form = await request.formData();
  const requested = typeof form.get('ownerId') === 'string' ? String(form.get('ownerId')) : null;
  const auth = await requireAssetOwner(requested);
  if (assetOwnerDenied(auth)) {
    return auth;
  }
  const visibility = form.get('visibility');
  const files = form.getAll('files').filter((item): item is File => item instanceof File && item.size > 0);
  if (typeof visibility !== 'string' || files.length === 0) {
    return NextResponse.json({error: 'Choose one or more files, and private or public'}, {status: 400});
  }
  const existing = await listDbSiteAssets(auth.ownerId);
  const batch = await uploadFiles(auth.ownerId, visibility, files, existing.map((asset) => asset.name));
  if (batch.assets.length === 0) {
    return NextResponse.json({error: batch.errors[0] ?? 'Could not upload the files'}, {status: 400});
  }
  return NextResponse.json({assets: batch.assets, errors: batch.errors});
}

export async function PATCH(request: Request): Promise<Response> {
  const body = (await request.json().catch(() => undefined)) as
    | {ownerId?: string; name?: string; nextName?: string; description?: string; visibility?: string}
    | undefined;
  const auth = await requireAssetOwner(body?.ownerId ?? null);
  if (assetOwnerDenied(auth)) {
    return auth;
  }
  if (typeof body?.name !== 'string') {
    return NextResponse.json({error: 'Choose an asset'}, {status: 400});
  }
  try {
    const asset = await updateDbSiteAsset(auth.ownerId, body.name, {
      nextName: typeof body.nextName === 'string' ? body.nextName : undefined,
      description: typeof body.description === 'string' ? body.description : undefined,
      visibility: typeof body.visibility === 'string' ? body.visibility : undefined,
    });
    return NextResponse.json({asset});
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not update the asset';
    return NextResponse.json({error: message}, {status: 400});
  }
}

import {NextResponse} from 'next/server';
import {assetOwnerDenied, requireAssetOwner} from '@/lib/admin/assetOwner';
import {copySiteAssetBytes, getDbSiteAsset, readStorageSiteAsset} from '@/lib/admin/siteAssetAccess';

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const auth = await requireAssetOwner(url.searchParams.get('ownerId'));
  if (assetOwnerDenied(auth)) {
    return auth;
  }
  const name = url.searchParams.get('name') ?? '';
  if (name.length === 0) {
    return NextResponse.json({error: 'Choose an asset'}, {status: 400});
  }
  try {
    const asset = await getDbSiteAsset(auth.ownerId, name);
    if (asset === undefined) {
      return NextResponse.json({error: 'Asset not found'}, {status: 404});
    }
    const bytes = await readStorageSiteAsset(asset);
    return new NextResponse(copySiteAssetBytes(bytes), {
      headers: {
        'Content-Type': asset.contentType,
        'Content-Disposition': `inline; filename="${asset.name}"`,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not read the asset';
    return NextResponse.json({error: message}, {status: 400});
  }
}

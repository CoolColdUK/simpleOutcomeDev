import {NextResponse} from 'next/server';
import {adminApiDenied, requireSignedInApi} from '@/lib/admin/requireAdminApi';
import {actingIsAdmin} from '@/lib/admin/requireSiteSession';
import type {SiteSessionContext} from '@/lib/admin/siteSession';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assetOwnerId(value: string | null): string | undefined {
  if (value === null || !UUID.test(value)) {
    return undefined;
  }
  return value;
}

export async function requireAssetOwner(requested: string | null): Promise<{session: SiteSessionContext; ownerId: string} | Response> {
  const session = await requireSignedInApi();
  if (adminApiDenied(session)) {
    return session;
  }
  if (!actingIsAdmin(session)) {
    return {session, ownerId: session.user.id};
  }
  const ownerId = assetOwnerId(requested);
  if (ownerId === undefined) {
    return NextResponse.json({error: 'Choose a client'}, {status: 400});
  }
  return {session, ownerId};
}

export function assetOwnerDenied(result: {session: SiteSessionContext; ownerId: string} | Response): result is Response {
  return result instanceof Response;
}

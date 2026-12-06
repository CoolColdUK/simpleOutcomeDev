'use client';

import {siteAssetNeedsDescription} from '@so/model';
import {useEffect, useState} from 'react';
import AdminAssetsUpload from '@/components/admin/AdminAssetsUpload';

interface OwnerOption {
  readonly id: string;
  readonly email: string;
}

interface AssetRow {
  readonly name: string;
  readonly description: string;
  readonly visibility: 'private' | 'public';
  readonly path: string | undefined;
  readonly contentType: string;
  readonly byteSize: number;
}

interface AssetDraft {
  readonly name: string;
  readonly description: string;
  readonly visibility: 'private' | 'public';
}

interface AssetLoadResult {
  readonly assets: AssetRow[];
  readonly error?: string;
}

export default function AdminAssetsPanel({admin, ownerId: signedInOwnerId}: {admin: boolean; ownerId: string}) {
  const [ownerFilter, setOwnerFilter] = useState('');
  const [ownerId, setOwnerId] = useState(admin ? '' : signedInOwnerId);
  const [owners, setOwners] = useState<OwnerOption[]>([]);
  const [ownersLoading, setOwnersLoading] = useState(false);
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, AssetDraft>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!admin) {
      return;
    }
    const handle = window.setTimeout(() => {
      void (async () => {
        setOwnersLoading(true);
        const params = new URLSearchParams({forOwnerPicker: '1'});
        if (ownerFilter.trim().length > 0) {
          params.set('q', ownerFilter.trim());
        }
        const response = await fetch(`/api/admin/users?${params.toString()}`);
        const payload = (await response.json().catch(() => ({}))) as {users?: OwnerOption[]};
        setOwnersLoading(false);
        if (!response.ok) {
          setOwners([]);
          return;
        }
        const next = payload.users ?? [];
        setOwners(next);
        setOwnerId((current) => (current.length > 0 && next.some((user) => user.id === current) ? current : (next[0]?.id ?? '')));
      })();
    }, 200);
    return () => window.clearTimeout(handle);
  }, [admin, ownerFilter]);

  async function fetchAssets(nextOwnerId: string): Promise<AssetLoadResult> {
    if (nextOwnerId.length === 0) {
      return {assets: []};
    }
    const response = await fetch(`/api/admin/assets?ownerId=${nextOwnerId}`);
    const payload = (await response.json().catch(() => ({}))) as {assets?: AssetRow[]; error?: string};
    if (!response.ok) {
      return {assets: [], error: payload.error ?? 'Could not list assets'};
    }
    return {assets: payload.assets ?? []};
  }

  async function loadAssets(nextOwnerId: string): Promise<void> {
    const result = await fetchAssets(nextOwnerId);
    setAssets(result.assets);
    if (result.error !== undefined) {
      setError(result.error);
    }
  }

  useEffect(() => {
    let ignore = false;
    void fetchAssets(ownerId).then((result) => {
      if (ignore) {
        return;
      }
      setAssets(result.assets);
      if (result.error !== undefined) {
        setError(result.error);
      }
    });
    return () => {
      ignore = true;
    };
  }, [ownerId]);

  const visibleAssets = ownerId.length === 0 ? [] : assets;

  return (
    <section>
      <div className="admin-card">
        <h1>Assets</h1>
        <p className="admin-muted">
          Photos, PDFs, notes, and contracts. Upload files, then ask the assistant to rename them and write a description. Later reads use that description.
        </p>
        {admin ? (
          <div className="admin-owner-picker">
            <label>
              Filter clients
              <input value={ownerFilter} onChange={(event) => setOwnerFilter(event.target.value)} placeholder="Search email" autoComplete="off" />
            </label>
            <label>
              Client
              <select value={ownerId} onChange={(event) => setOwnerId(event.target.value)} disabled={ownersLoading || owners.length === 0}>
                {owners.length === 0 ? <option value="">{ownersLoading ? 'Loading…' : 'No clients'}</option> : null}
                {owners.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.email}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}
        {error ? <p className="admin-error">{error}</p> : null}
        {visibleAssets.length === 0 ? <p className="admin-muted">No files yet.</p> : null}
        <table className="admin-table">
          <thead>
            <tr>
              <th>File</th>
              <th>Description</th>
              <th>Visibility</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {visibleAssets.map((asset) => {
              const draft = drafts[asset.name] ?? {name: asset.name, description: asset.description, visibility: asset.visibility};
              return (
                <tr key={asset.name}>
                  <td>
                    <input
                      value={draft.name}
                      onChange={(event) => setDrafts((current) => ({...current, [asset.name]: {...draft, name: event.target.value}}))}
                      aria-label={`Name ${asset.name}`}
                    />
                    <div className="admin-muted">
                      {asset.contentType} · {asset.byteSize} bytes
                      {siteAssetNeedsDescription(asset.description) ? ' · needs a description' : ''}
                    </div>
                    <a href={`/api/admin/assets/file?ownerId=${ownerId}&name=${encodeURIComponent(asset.name)}`}>Open</a>
                  </td>
                  <td>
                    <textarea
                      value={draft.description}
                      onChange={(event) => setDrafts((current) => ({...current, [asset.name]: {...draft, description: event.target.value}}))}
                      aria-label={`Description for ${asset.name}`}
                    />
                  </td>
                  <td>
                    <select
                      value={draft.visibility}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [asset.name]: {...draft, visibility: event.target.value === 'public' ? 'public' : 'private'},
                        }))
                      }
                      aria-label={`Visibility for ${asset.name}`}
                    >
                      <option value="private">Private</option>
                      <option value="public">Public</option>
                    </select>
                    {asset.path === undefined ? null : <div className="admin-muted">{asset.path}</div>}
                  </td>
                  <td>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        setError('');
                        const response = await fetch('/api/admin/assets', {
                          method: 'PATCH',
                          headers: {'Content-Type': 'application/json'},
                          body: JSON.stringify({
                            ownerId,
                            name: asset.name,
                            nextName: draft.name,
                            description: draft.description,
                            visibility: draft.visibility,
                          }),
                        });
                        const payload = (await response.json().catch(() => ({}))) as {asset?: AssetRow; error?: string};
                        setBusy(false);
                        if (!response.ok || payload.asset === undefined) {
                          setError(payload.error ?? 'Could not update the asset');
                          return;
                        }
                        const saved = payload.asset;
                        setDrafts((current) => {
                          const next = {...current};
                          delete next[asset.name];
                          return next;
                        });
                        setAssets((current) =>
                          current.map((item) => (item.name === asset.name ? saved : item)).sort((left, right) => left.name.localeCompare(right.name)),
                        );
                      }}
                    >
                      Save
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="admin-card">
        <h2>Upload</h2>
        <AdminAssetsUpload
          ownerId={ownerId}
          disabled={busy}
          onUploaded={async (message) => {
            setError(message);
            await loadAssets(ownerId);
          }}
        />
      </div>
    </section>
  );
}

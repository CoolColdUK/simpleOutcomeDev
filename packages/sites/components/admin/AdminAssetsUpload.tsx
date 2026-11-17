'use client';

import {useState} from 'react';

export default function AdminAssetsUpload({
  ownerId,
  disabled,
  onUploaded,
}: {
  ownerId: string;
  disabled: boolean;
  onUploaded: (message: string) => Promise<void>;
}) {
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="admin-form"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const files = new FormData(form).getAll('files').filter((item): item is File => item instanceof File && item.size > 0);
        if (files.length === 0 || ownerId.length === 0) {
          setError('Choose one or more files');
          return;
        }
        setBusy(true);
        setError('');
        const body = new FormData();
        body.set('ownerId', ownerId);
        body.set('visibility', visibility);
        files.forEach((file) => body.append('files', file));
        const response = await fetch('/api/admin/assets', {method: 'POST', body});
        const payload = (await response.json().catch(() => ({}))) as {assets?: {name: string}[]; errors?: string[]; error?: string};
        setBusy(false);
        if (!response.ok) {
          setError(payload.error ?? 'Could not upload the files');
          return;
        }
        form.reset();
        setVisibility('private');
        const failed = payload.errors ?? [];
        const count = payload.assets?.length ?? 0;
        const note = failed.length === 0 ? `${count} file${count === 1 ? '' : 's'} uploaded. Ask the assistant to name them and write descriptions.` : failed.join(' ');
        if (failed.length > 0 && count === 0) {
          setError(note);
          return;
        }
        setError(failed.length > 0 ? note : '');
        await onUploaded(failed.length > 0 ? note : '');
      }}
    >
      <label>
        Files
        <input name="files" type="file" required multiple accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,.md" />
      </label>
      <label>
        Who can see them
        <select value={visibility} onChange={(event) => setVisibility(event.target.value === 'public' ? 'public' : 'private')}>
          <option value="private">Private — client and operator</option>
          <option value="public">Public — can be used on the website</option>
        </select>
      </label>
      {error ? <p className="admin-error">{error}</p> : null}
      <button type="submit" disabled={busy || disabled || ownerId.length === 0}>
        Upload
      </button>
    </form>
  );
}

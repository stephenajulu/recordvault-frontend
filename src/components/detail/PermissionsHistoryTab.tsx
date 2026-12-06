import { useEffect, useState, type FormEvent } from 'react';
import { Check, History, Save, Shield } from 'lucide-react';
import type { DocumentHistoryResult } from '../../api/endpoints/documents';
import type {
  Document,
  DocumentPermissions,
  GroupSummary,
  PatchedDocumentRequest,
  UserSummary,
} from '../../api/types';
import { formatDateTime } from '../../utils/records';
import { ErrorBanner } from '../ui/StateBlocks';

interface PermissionsHistoryTabProps {
  doc: Document;
  users: UserSummary[];
  groups: GroupSummary[];
  userMap: Map<number, UserSummary>;
  groupMap: Map<number, GroupSummary>;
  history: DocumentHistoryResult | undefined;
  historyLoading: boolean;
  historyError: unknown;
  isSaving: boolean;
  saveError: unknown;
  onSavePermissions: (payload: PatchedDocumentRequest) => Promise<void>;
  onRetryHistory: () => void;
}

function toggleId(list: number[], id: number): number[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

export function PermissionsHistoryTab({
  doc,
  users,
  groups,
  userMap,
  groupMap,
  history,
  historyLoading,
  historyError,
  isSaving,
  saveError,
  onSavePermissions,
  onRetryHistory,
}: PermissionsHistoryTabProps) {
  const [ownerId, setOwnerId] = useState<string>(
    doc.owner !== null ? String(doc.owner) : '',
  );
  const [perms, setPerms] = useState<DocumentPermissions>({
    view: {
      users: doc.permissions?.view.users ?? [],
      groups: doc.permissions?.view.groups ?? [],
    },
    change: {
      users: doc.permissions?.change.users ?? [],
      groups: doc.permissions?.change.groups ?? [],
    },
  });
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setOwnerId(doc.owner !== null ? String(doc.owner) : '');
    setPerms({
      view: {
        users: doc.permissions?.view.users ?? [],
        groups: doc.permissions?.view.groups ?? [],
      },
      change: {
        users: doc.permissions?.change.users ?? [],
        groups: doc.permissions?.change.groups ?? [],
      },
    });
  }, [doc]);

  const canManagePermissions = doc.user_can_change && (users.length > 0 || groups.length > 0);

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavedNotice(false);
    await onSavePermissions({
      owner: ownerId ? Number(ownerId) : null,
      set_permissions: perms,
    });
    setSavedNotice(true);
  }

  return (
    <div className="space-y-6">
      <section aria-label="Record permissions" className="space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-2">
          <Shield className="h-4 w-4 text-muted" aria-hidden="true" />
          <h3 className="mono-meta text-[11px] font-medium text-fg">
            Access &amp; Ownership
          </h3>
        </div>

        {saveError ? (
          <ErrorBanner error={saveError} title="Could not update permissions" />
        ) : null}

        {savedNotice && !isSaving && !saveError ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded border border-success/40 bg-success/10 px-3.5 py-2.5 text-sm text-fg"
          >
            <Check className="h-4 w-4 text-success" aria-hidden="true" />
            <span>Permissions updated.</span>
          </div>
        ) : null}

        {canManagePermissions ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label
                htmlFor="perm-owner"
                className="mono-meta mb-1.5 block text-[10px] text-muted"
              >
                Record Owner
              </label>
              <select
                id="perm-owner"
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                disabled={isSaving}
                className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg focus:border-primary focus:outline-none"
              >
                <option value="">Unassigned (Shared)</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {`${u.first_name} ${u.last_name}`.trim() || u.username} (
                    {u.username})
                  </option>
                ))}
              </select>
            </div>

            {users.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="mono-meta mb-1.5 text-[10px] text-muted">
                    View Access (Users)
                  </p>
                  <div className="max-h-40 space-y-1 overflow-auto rounded border border-border bg-surface p-2">
                    {users.map((u) => (
                      <label
                        key={u.id}
                        className="flex min-h-[36px] cursor-pointer items-center gap-2 rounded-sm px-2 text-xs text-fg hover:bg-surface-elevated"
                      >
                        <input
                          type="checkbox"
                          checked={perms.view.users.includes(u.id)}
                          onChange={() =>
                            setPerms((prev) => ({
                              ...prev,
                              view: {
                                ...prev.view,
                                users: toggleId(prev.view.users, u.id),
                              },
                            }))
                          }
                          className="h-4 w-4 accent-primary"
                        />
                        <span>{u.username}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mono-meta mb-1.5 text-[10px] text-muted">
                    Edit Access (Users)
                  </p>
                  <div className="max-h-40 space-y-1 overflow-auto rounded border border-border bg-surface p-2">
                    {users.map((u) => (
                      <label
                        key={u.id}
                        className="flex min-h-[36px] cursor-pointer items-center gap-2 rounded-sm px-2 text-xs text-fg hover:bg-surface-elevated"
                      >
                        <input
                          type="checkbox"
                          checked={perms.change.users.includes(u.id)}
                          onChange={() =>
                            setPerms((prev) => ({
                              ...prev,
                              change: {
                                ...prev.change,
                                users: toggleId(prev.change.users, u.id),
                              },
                            }))
                          }
                          className="h-4 w-4 accent-primary"
                        />
                        <span>{u.username}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {groups.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="mono-meta mb-1.5 text-[10px] text-muted">
                    View Access (Groups)
                  </p>
                  <div className="max-h-36 space-y-1 overflow-auto rounded border border-border bg-surface p-2">
                    {groups.map((g) => (
                      <label
                        key={g.id}
                        className="flex min-h-[36px] cursor-pointer items-center gap-2 rounded-sm px-2 text-xs text-fg hover:bg-surface-elevated"
                      >
                        <input
                          type="checkbox"
                          checked={perms.view.groups.includes(g.id)}
                          onChange={() =>
                            setPerms((prev) => ({
                              ...prev,
                              view: {
                                ...prev.view,
                                groups: toggleId(prev.view.groups, g.id),
                              },
                            }))
                          }
                          className="h-4 w-4 accent-primary"
                        />
                        <span>{g.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mono-meta mb-1.5 text-[10px] text-muted">
                    Edit Access (Groups)
                  </p>
                  <div className="max-h-36 space-y-1 overflow-auto rounded border border-border bg-surface p-2">
                    {groups.map((g) => (
                      <label
                        key={g.id}
                        className="flex min-h-[36px] cursor-pointer items-center gap-2 rounded-sm px-2 text-xs text-fg hover:bg-surface-elevated"
                      >
                        <input
                          type="checkbox"
                          checked={perms.change.groups.includes(g.id)}
                          onChange={() =>
                            setPerms((prev) => ({
                              ...prev,
                              change: {
                                ...prev.change,
                                groups: toggleId(prev.change.groups, g.id),
                              },
                            }))
                          }
                          className="h-4 w-4 accent-primary"
                        />
                        <span>{g.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{isSaving ? 'Saving…' : 'Save permissions'}</span>
            </button>
          </form>
        ) : (
          <dl className="grid grid-cols-1 gap-3 rounded border border-border bg-surface p-4 text-xs sm:grid-cols-2">
            <div>
              <dt className="mono-meta text-[10px] text-muted">Owner</dt>
              <dd className="mt-1 font-medium text-fg">
                {doc.owner !== null
                  ? userMap.get(doc.owner)?.username ?? `User #${doc.owner}`
                  : 'Unassigned'}
              </dd>
            </div>
            <div>
              <dt className="mono-meta text-[10px] text-muted">Your Rights</dt>
              <dd className="mt-1 font-medium text-fg">
                {doc.user_can_change ? 'View & Edit' : 'View Only'}
              </dd>
            </div>
            <div>
              <dt className="mono-meta text-[10px] text-muted">
                View Groups
              </dt>
              <dd className="mt-1 text-fg">
                {doc.permissions?.view.groups.length
                  ? doc.permissions.view.groups
                      .map((gid) => groupMap.get(gid)?.name ?? `Group #${gid}`)
                      .join(', ')
                  : 'Default'}
              </dd>
            </div>
            <div>
              <dt className="mono-meta text-[10px] text-muted">
                Edit Groups
              </dt>
              <dd className="mt-1 text-fg">
                {doc.permissions?.change.groups.length
                  ? doc.permissions.change.groups
                      .map((gid) => groupMap.get(gid)?.name ?? `Group #${gid}`)
                      .join(', ')
                  : 'Default'}
              </dd>
            </div>
          </dl>
        )}
      </section>

      <section aria-label="Change history" className="space-y-3">
        <div className="flex items-center gap-2 border-b border-border pb-2">
          <History className="h-4 w-4 text-muted" aria-hidden="true" />
          <h3 className="mono-meta text-[11px] font-medium text-fg">
            Audit &amp; Change Log
          </h3>
        </div>

        {historyError ? (
          <ErrorBanner
            error={historyError}
            title="Unable to load audit log"
            onRetry={onRetryHistory}
          />
        ) : historyLoading ? (
          <div className="h-24 animate-pulse rounded border border-border bg-surface" />
        ) : history && !history.available ? (
          <div className="rounded border border-border bg-surface px-4 py-5 text-xs text-muted">
            {history.reason === 'disabled'
              ? 'Document audit history is not enabled on this archive server.'
              : 'Audit history is restricted to authorised administrators.'}
          </div>
        ) : !history || history.entries.length === 0 ? (
          <div className="rounded border border-border bg-surface px-4 py-5 text-xs text-muted">
            No change history recorded for this document.
          </div>
        ) : (
          <ul className="divide-y divide-border rounded border border-border bg-bg">
            {history.entries.map((entry) => (
              <li key={entry.id} className="p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="mono-meta text-[10px] font-medium text-fg">
                    {entry.action}
                  </span>
                  <span className="mono-meta text-[10px] text-muted">
                    {entry.actor?.username ?? 'System'} ·{' '}
                    {formatDateTime(entry.timestamp)}
                  </span>
                </div>
                {entry.changes && Object.keys(entry.changes).length > 0 ? (
                  <div className="mt-2 space-y-1 font-mono text-[11px] text-muted">
                    {Object.entries(entry.changes).map(([field, delta]) => (
                      <div key={field} className="break-all">
                        <span className="text-fg">{field}:</span>{' '}
                        {typeof delta === 'string'
                          ? delta
                          : JSON.stringify(delta)}
                      </div>
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

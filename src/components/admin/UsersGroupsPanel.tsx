import { useState, type FormEvent } from 'react';
import { Edit3, Plus, Shield, Trash2, Users as UsersIcon, X } from 'lucide-react';
import type {
  GroupSummary,
  GroupWriteRequest,
  UserSummary,
  UserWriteRequest,
} from '../../api/types';
import { ErrorBanner } from '../ui/StateBlocks';

const COMMON_PERMISSIONS: Array<{ code: string; label: string }> = [
  { code: 'documents.view_document', label: 'View documents' },
  { code: 'documents.add_document', label: 'Upload documents' },
  { code: 'documents.change_document', label: 'Edit documents' },
  { code: 'documents.delete_document', label: 'Delete documents' },
  { code: 'documents.view_tag', label: 'View tags' },
  { code: 'documents.change_tag', label: 'Manage tags' },
  { code: 'documents.view_correspondent', label: 'View correspondents' },
  { code: 'documents.change_correspondent', label: 'Manage correspondents' },
  { code: 'documents.view_documenttype', label: 'View document types' },
  { code: 'documents.change_documenttype', label: 'Manage document types' },
  { code: 'documents.view_savedview', label: 'View saved views' },
  { code: 'documents.change_savedview', label: 'Manage saved views' },
  { code: 'documents.view_workflow', label: 'View workflows' },
  { code: 'documents.change_workflow', label: 'Manage workflows' },
  { code: 'paperless_mail.view_mailaccount', label: 'View mail accounts' },
  { code: 'paperless_mail.change_mailaccount', label: 'Manage mail accounts' },
  { code: 'auth.view_user', label: 'View users' },
  { code: 'auth.change_user', label: 'Manage users' },
  { code: 'auth.view_group', label: 'View groups' },
  { code: 'auth.change_group', label: 'Manage groups' },
];

interface UsersGroupsPanelProps {
  users: UserSummary[];
  groups: GroupSummary[];
  isLoading: boolean;
  error: unknown;
  onCreateUser: (payload: UserWriteRequest) => Promise<void>;
  onUpdateUser: (id: number, payload: Partial<UserWriteRequest>) => Promise<void>;
  onDeleteUser: (id: number) => Promise<void>;
  onCreateGroup: (payload: GroupWriteRequest) => Promise<void>;
  onUpdateGroup: (id: number, payload: Partial<GroupWriteRequest>) => Promise<void>;
  onDeleteGroup: (id: number) => Promise<void>;
}

export function UsersGroupsPanel({
  users,
  groups,
  isLoading,
  error,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
  onCreateGroup,
  onUpdateGroup,
  onDeleteGroup,
}: UsersGroupsPanelProps) {
  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isStaff, setIsStaff] = useState(false);
  const [isSuperuser, setIsSuperuser] = useState(false);
  const [userGroups, setUserGroups] = useState<number[]>([]);

  const [showGroupForm, setShowGroupForm] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<number | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupPerms, setGroupPerms] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [mutationError, setMutationError] = useState<unknown>(null);

  function openCreateUser() {
    setEditingUserId(null);
    setUsername('');
    setEmail('');
    setFirstName('');
    setLastName('');
    setPassword('');
    setIsActive(true);
    setIsStaff(false);
    setIsSuperuser(false);
    setUserGroups([]);
    setMutationError(null);
    setShowUserForm(true);
  }

  function openEditUser(u: UserSummary) {
    setEditingUserId(u.id);
    setUsername(u.username);
    setEmail(u.email ?? '');
    setFirstName(u.first_name ?? '');
    setLastName(u.last_name ?? '');
    setPassword('');
    setIsActive(u.is_active);
    setIsStaff(Boolean(u.is_staff));
    setIsSuperuser(u.is_superuser);
    setUserGroups(u.groups ?? []);
    setMutationError(null);
    setShowUserForm(true);
  }

  async function submitUser(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!username.trim()) {
      setMutationError(new Error('Username is required.'));
      return;
    }
    if (editingUserId === null && !password) {
      setMutationError(new Error('Password is required when creating a user.'));
      return;
    }

    const payload: UserWriteRequest = {
      username: username.trim(),
      email: email.trim(),
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      is_active: isActive,
      is_staff: isStaff,
      is_superuser: isSuperuser,
      groups: userGroups,
      user_permissions: [],
    };
    if (password) {
      payload.password = password;
    }

    setSubmitting(true);
    setMutationError(null);
    try {
      if (editingUserId !== null) {
        await onUpdateUser(editingUserId, payload);
      } else {
        await onCreateUser(payload);
      }
      setShowUserForm(false);
      setEditingUserId(null);
      setPassword('');
    } catch (err) {
      setMutationError(err);
    } finally {
      setSubmitting(false);
    }
  }

  function openCreateGroup() {
    setEditingGroupId(null);
    setGroupName('');
    setGroupPerms(['documents.view_document']);
    setMutationError(null);
    setShowGroupForm(true);
  }

  function openEditGroup(g: GroupSummary) {
    setEditingGroupId(g.id);
    setGroupName(g.name);
    setGroupPerms(g.permissions ?? []);
    setMutationError(null);
    setShowGroupForm(true);
  }

  async function submitGroup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!groupName.trim()) {
      setMutationError(new Error('Group name is required.'));
      return;
    }

    setSubmitting(true);
    setMutationError(null);
    try {
      const payload: GroupWriteRequest = {
        name: groupName.trim(),
        permissions: groupPerms,
      };
      if (editingGroupId !== null) {
        await onUpdateGroup(editingGroupId, payload);
      } else {
        await onCreateGroup(payload);
      }
      setShowGroupForm(false);
      setEditingGroupId(null);
    } catch (err) {
      setMutationError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {error ? (
        <ErrorBanner
          error={error}
          title="Unable to load directory & permissions"
        />
      ) : null}
      {mutationError ? (
        <ErrorBanner error={mutationError} title="Access update failed" />
      ) : null}

      <section aria-label="Users" className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-semibold text-fg">
              Workspace Users
            </h2>
            <p className="text-xs text-muted">
              Manage staff accounts, active status, and group memberships.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateUser}
            className="inline-flex min-h-[44px] items-center gap-2 rounded bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New User</span>
          </button>
        </div>

        {showUserForm ? (
          <form
            onSubmit={submitUser}
            className="space-y-4 rounded border border-primary/40 bg-surface p-5"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-display text-base font-semibold text-fg">
                {editingUserId !== null ? 'Edit User' : 'Create User'}
              </h3>
              <button
                type="button"
                onClick={() => setShowUserForm(false)}
                aria-label="Close user form"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm text-muted hover:text-fg"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="u-username"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Username
                </label>
                <input
                  id="u-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                />
              </div>

              <div>
                <label
                  htmlFor="u-email"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Email
                </label>
                <input
                  id="u-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                />
              </div>

              <div>
                <label
                  htmlFor="u-first"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  First Name
                </label>
                <input
                  id="u-first"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                />
              </div>

              <div>
                <label
                  htmlFor="u-last"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Last Name
                </label>
                <input
                  id="u-last"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="u-pass"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  {editingUserId !== null
                    ? 'New Password (leave blank to keep unchanged)'
                    : 'Password'}
                </label>
                <input
                  id="u-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5">
              <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs text-fg">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                <span>Active account</span>
              </label>
              <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs text-fg">
                <input
                  type="checkbox"
                  checked={isStaff}
                  onChange={(e) => setIsStaff(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                <span>Staff role</span>
              </label>
              <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs text-fg">
                <input
                  type="checkbox"
                  checked={isSuperuser}
                  onChange={(e) => setIsSuperuser(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                <span>Administrator (Superuser)</span>
              </label>
            </div>

            {groups.length > 0 ? (
              <div>
                <span className="mono-meta mb-1.5 block text-[10px] text-muted">
                  Group Memberships
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {groups.map((g) => {
                    const active = userGroups.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setUserGroups((prev) =>
                            prev.includes(g.id)
                              ? prev.filter((id) => id !== g.id)
                              : [...prev, g.id],
                          )
                        }
                        className={[
                          'mono-meta min-h-[34px] rounded-sm border px-2.5 text-[10px]',
                          active
                            ? 'border-primary bg-primary-tint text-[var(--brand-accent-text)]'
                            : 'border-border bg-bg text-muted',
                        ].join(' ')}
                      >
                        {g.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="flex items-center gap-2 border-t border-border pt-4">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] rounded bg-primary px-5 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
              >
                {submitting ? 'Saving…' : 'Save User'}
              </button>
              <button
                type="button"
                onClick={() => setShowUserForm(false)}
                className="min-h-[44px] rounded border border-border bg-surface-elevated px-4 text-xs font-medium text-fg"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {isLoading ? (
          <div className="h-24 animate-pulse rounded border border-border bg-surface" />
        ) : users.length === 0 ? (
          <div className="rounded border border-border bg-surface px-4 py-8 text-center text-xs text-muted">
            No users returned (administrator permissions may be required).
          </div>
        ) : (
          <div className="divide-y divide-border rounded border border-border bg-surface-elevated">
            {users.map((u) => {
              const fullName = `${u.first_name} ${u.last_name}`.trim();
              return (
                <div
                  key={u.id}
                  className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <UsersIcon
                        className="h-4 w-4 text-muted"
                        aria-hidden="true"
                      />
                      <span className="font-display text-sm font-semibold text-fg">
                        {fullName || u.username}
                      </span>
                      <span className="mono-meta text-[10px] text-muted">
                        @{u.username}
                      </span>
                      {u.is_superuser ? (
                        <span className="mono-meta rounded-sm bg-primary-tint px-1.5 py-0.5 text-[10px] text-[var(--brand-accent-text)]">
                          Admin
                        </span>
                      ) : null}
                      {!u.is_active ? (
                        <span className="mono-meta rounded-sm bg-danger/15 px-1.5 py-0.5 text-[10px] text-danger">
                          Disabled
                        </span>
                      ) : null}
                    </div>
                    <p className="mono-meta mt-0.5 text-[11px] text-muted">
                      {u.email || 'No email'} · {(u.groups ?? []).length} group
                      {(u.groups ?? []).length === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditUser(u)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteUser(u.id)}
                      aria-label={`Delete user ${u.username}`}
                      className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-sm border border-border bg-surface text-muted hover:border-danger/40 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section aria-label="Permission groups" className="space-y-4 border-t border-border pt-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-semibold text-fg">
              Permission Groups
            </h2>
            <p className="text-xs text-muted">
              Bundle role capabilities such as Legal Reviewers, Finance Viewers, or Records Officers.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateGroup}
            className="inline-flex min-h-[44px] items-center gap-2 rounded bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Group</span>
          </button>
        </div>

        {showGroupForm ? (
          <form
            onSubmit={submitGroup}
            className="space-y-4 rounded border border-primary/40 bg-surface p-5"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-display text-base font-semibold text-fg">
                {editingGroupId !== null ? 'Edit Group' : 'Create Group'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGroupForm(false)}
                aria-label="Close group form"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm text-muted hover:text-fg"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div>
              <label
                htmlFor="g-name"
                className="mono-meta mb-1 block text-[10px] text-muted"
              >
                Group Name
              </label>
              <input
                id="g-name"
                type="text"
                required
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. Legal Partners"
                className="min-h-[44px] w-full max-w-md rounded border border-input-border bg-bg px-3 text-sm text-fg"
              />
            </div>

            <div>
              <span className="mono-meta mb-2 block text-[10px] text-muted">
                Capabilities
              </span>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {COMMON_PERMISSIONS.map((perm) => (
                  <label
                    key={perm.code}
                    className="flex min-h-[36px] cursor-pointer items-center gap-2 rounded-sm border border-border bg-bg px-2.5 text-xs text-fg"
                  >
                    <input
                      type="checkbox"
                      checked={groupPerms.includes(perm.code)}
                      onChange={() =>
                        setGroupPerms((prev) =>
                          prev.includes(perm.code)
                            ? prev.filter((p) => p !== perm.code)
                            : [...prev, perm.code],
                        )
                      }
                      className="h-4 w-4 accent-primary"
                    />
                    <span>{perm.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-border pt-4">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] rounded bg-primary px-5 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
              >
                {submitting ? 'Saving…' : 'Save Group'}
              </button>
              <button
                type="button"
                onClick={() => setShowGroupForm(false)}
                className="min-h-[44px] rounded border border-border bg-surface-elevated px-4 text-xs font-medium text-fg"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {groups.length === 0 ? (
          <div className="rounded border border-border bg-surface px-4 py-8 text-center text-xs text-muted">
            No permission groups defined yet.
          </div>
        ) : (
          <div className="divide-y divide-border rounded border border-border bg-surface-elevated">
            {groups.map((g) => (
              <div
                key={g.id}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-muted" aria-hidden="true" />
                    <span className="font-display text-sm font-semibold text-fg">
                      {g.name}
                    </span>
                  </div>
                  <p className="mono-meta mt-0.5 text-[11px] text-muted">
                    {(g.permissions ?? []).length} assigned permission
                    {(g.permissions ?? []).length === 1 ? '' : 's'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditGroup(g)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteGroup(g.id)}
                    aria-label={`Delete group ${g.name}`}
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-sm border border-border bg-surface text-muted hover:border-danger/40 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

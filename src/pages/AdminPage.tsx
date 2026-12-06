import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
  createGroup,
  createMailAccount,
  createMailRule,
  createUser,
  createWorkflow,
  deleteGroup,
  deleteMailAccount,
  deleteMailRule,
  deleteUser,
  deleteWorkflow,
  fetchGroupsAdmin,
  fetchMailAccounts,
  fetchMailRules,
  fetchSystemStatistics,
  fetchSystemStatus,
  fetchUsersAdmin,
  fetchWorkflows,
  updateGroup,
  updateMailAccount,
  updateMailRule,
  updateUser,
  updateWorkflow,
} from '../api/endpoints/admin';
import type {
  GroupWriteRequest,
  MailAccountRequest,
  MailRuleRequest,
  UserWriteRequest,
  WorkflowRequest,
} from '../api/types';
import { useAuth } from '../state/authStore';
import {
  canAccessAdminTab,
  type AdminTab,
} from '../utils/permissions';
import { useTaxonomies } from '../hooks/useTaxonomies';
import { MailPanel } from '../components/admin/MailPanel';
import { SystemStatusPanel } from '../components/admin/SystemStatusPanel';
import { UsersGroupsPanel } from '../components/admin/UsersGroupsPanel';
import { WorkflowsPanel } from '../components/admin/WorkflowsPanel';

const ADMIN_TABS: Array<{ key: AdminTab; label: string }> = [
  { key: 'workflows', label: 'Workflows' },
  { key: 'mail', label: 'Mail Accounts & Rules' },
  { key: 'access', label: 'Users & Groups' },
  { key: 'status', label: 'System Status' },
];

export function AdminPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const visibleTabs = ADMIN_TABS.filter((tab) => canAccessAdminTab(user, tab.key));
  const rawTab = searchParams.get('tab') as AdminTab | null;
  const activeTab: AdminTab = visibleTabs.some((t) => t.key === rawTab)
    ? (rawTab as AdminTab)
    : (visibleTabs[0]?.key ?? 'workflows');

  const taxonomies = useTaxonomies();

  const workflowsQuery = useQuery({
    queryKey: ['admin', 'workflows'],
    queryFn: ({ signal }) => fetchWorkflows(signal),
    enabled: activeTab === 'workflows' && canAccessAdminTab(user, 'workflows'),
  });

  const mailAccountsQuery = useQuery({
    queryKey: ['admin', 'mail_accounts'],
    queryFn: ({ signal }) => fetchMailAccounts(signal),
    enabled: activeTab === 'mail' && canAccessAdminTab(user, 'mail'),
  });

  const mailRulesQuery = useQuery({
    queryKey: ['admin', 'mail_rules'],
    queryFn: ({ signal }) => fetchMailRules(signal),
    enabled: activeTab === 'mail' && canAccessAdminTab(user, 'mail'),
  });

  const usersQuery = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: ({ signal }) => fetchUsersAdmin(signal),
    enabled: activeTab === 'access' && canAccessAdminTab(user, 'access'),
  });

  const groupsQuery = useQuery({
    queryKey: ['admin', 'groups'],
    queryFn: ({ signal }) => fetchGroupsAdmin(signal),
    enabled: activeTab === 'access' && canAccessAdminTab(user, 'access'),
  });

  const statusQuery = useQuery({
    queryKey: ['admin', 'status'],
    queryFn: ({ signal }) => fetchSystemStatus(signal),
    enabled: activeTab === 'status' && canAccessAdminTab(user, 'status'),
  });

  const statsQuery = useQuery({
    queryKey: ['admin', 'statistics'],
    queryFn: ({ signal }) => fetchSystemStatistics(signal),
    enabled: activeTab === 'status' && canAccessAdminTab(user, 'status'),
  });

  const createWfMut = useMutation({
    mutationFn: (p: WorkflowRequest) => createWorkflow(p),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['admin', 'workflows'] }),
  });

  const updateWfMut = useMutation({
    mutationFn: ({ id, p }: { id: number; p: Partial<WorkflowRequest> }) =>
      updateWorkflow(id, p),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['admin', 'workflows'] }),
  });

  const deleteWfMut = useMutation({
    mutationFn: deleteWorkflow,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['admin', 'workflows'] }),
  });

  const createMailAccMut = useMutation({
    mutationFn: (p: MailAccountRequest) => createMailAccount(p),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['admin', 'mail_accounts'] }),
  });

  const updateMailAccMut = useMutation({
    mutationFn: ({ id, p }: { id: number; p: Partial<MailAccountRequest> }) =>
      updateMailAccount(id, p),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['admin', 'mail_accounts'] }),
  });

  const deleteMailAccMut = useMutation({
    mutationFn: deleteMailAccount,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['admin', 'mail_accounts'] }),
  });

  const createMailRuleMut = useMutation({
    mutationFn: (p: MailRuleRequest) => createMailRule(p),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['admin', 'mail_rules'] }),
  });

  const updateMailRuleMut = useMutation({
    mutationFn: ({ id, p }: { id: number; p: Partial<MailRuleRequest> }) =>
      updateMailRule(id, p),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['admin', 'mail_rules'] }),
  });

  const deleteMailRuleMut = useMutation({
    mutationFn: deleteMailRule,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['admin', 'mail_rules'] }),
  });

  const createUserMut = useMutation({
    mutationFn: (p: UserWriteRequest) => createUser(p),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      void queryClient.invalidateQueries({ queryKey: ['directory', 'users'] });
    },
  });

  const updateUserMut = useMutation({
    mutationFn: ({ id, p }: { id: number; p: Partial<UserWriteRequest> }) =>
      updateUser(id, p),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      void queryClient.invalidateQueries({ queryKey: ['directory', 'users'] });
    },
  });

  const deleteUserMut = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      void queryClient.invalidateQueries({ queryKey: ['directory', 'users'] });
    },
  });

  const createGroupMut = useMutation({
    mutationFn: (p: GroupWriteRequest) => createGroup(p),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'groups'] });
      void queryClient.invalidateQueries({ queryKey: ['directory', 'groups'] });
    },
  });

  const updateGroupMut = useMutation({
    mutationFn: ({ id, p }: { id: number; p: Partial<GroupWriteRequest> }) =>
      updateGroup(id, p),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'groups'] });
      void queryClient.invalidateQueries({ queryKey: ['directory', 'groups'] });
    },
  });

  const deleteGroupMut = useMutation({
    mutationFn: deleteGroup,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'groups'] });
      void queryClient.invalidateQueries({ queryKey: ['directory', 'groups'] });
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 border-b border-border pb-5">
        <p className="mono-meta text-[11px] text-muted">Workspace Operations</p>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-fg">
          Administration
        </h1>
        <p className="mt-1 text-sm text-muted">
          Automate record workflows, configure email ingestion, manage user access, and monitor system health.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Administration sections"
        className="mb-6 flex overflow-x-auto border-b border-border"
      >
        {visibleTabs.map((tab) => {
          const selected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setSearchParams({ tab: tab.key })}
              className={[
                'min-h-[44px] shrink-0 border-b-2 px-4 text-xs font-medium transition-colors',
                selected
                  ? 'border-primary text-[var(--brand-accent-text)]'
                  : 'border-transparent text-muted hover:text-fg',
              ].join(' ')}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'workflows' ? (
        <WorkflowsPanel
          workflows={workflowsQuery.data ?? []}
          isLoading={workflowsQuery.isLoading}
          error={workflowsQuery.error}
          tags={taxonomies.tags}
          correspondents={taxonomies.correspondents}
          documentTypes={taxonomies.documentTypes}
          storagePaths={taxonomies.storagePaths}
          onCreate={async (p) => {
            await createWfMut.mutateAsync(p);
          }}
          onUpdate={async (id, p) => {
            await updateWfMut.mutateAsync({ id, p });
          }}
          onDelete={async (id) => {
            await deleteWfMut.mutateAsync(id);
          }}
        />
      ) : activeTab === 'mail' ? (
        <MailPanel
          accounts={mailAccountsQuery.data ?? []}
          rules={mailRulesQuery.data ?? []}
          isLoading={mailAccountsQuery.isLoading || mailRulesQuery.isLoading}
          error={mailAccountsQuery.error ?? mailRulesQuery.error}
          tags={taxonomies.tags}
          correspondents={taxonomies.correspondents}
          documentTypes={taxonomies.documentTypes}
          onCreateAccount={async (p) => {
            await createMailAccMut.mutateAsync(p);
          }}
          onUpdateAccount={async (id, p) => {
            await updateMailAccMut.mutateAsync({ id, p });
          }}
          onDeleteAccount={async (id) => {
            await deleteMailAccMut.mutateAsync(id);
          }}
          onCreateRule={async (p) => {
            await createMailRuleMut.mutateAsync(p);
          }}
          onUpdateRule={async (id, p) => {
            await updateMailRuleMut.mutateAsync({ id, p });
          }}
          onDeleteRule={async (id) => {
            await deleteMailRuleMut.mutateAsync(id);
          }}
        />
      ) : activeTab === 'access' ? (
        <UsersGroupsPanel
          users={usersQuery.data ?? []}
          groups={groupsQuery.data ?? []}
          isLoading={usersQuery.isLoading || groupsQuery.isLoading}
          error={usersQuery.error ?? groupsQuery.error}
          onCreateUser={async (p) => {
            await createUserMut.mutateAsync(p);
          }}
          onUpdateUser={async (id, p) => {
            await updateUserMut.mutateAsync({ id, p });
          }}
          onDeleteUser={async (id) => {
            await deleteUserMut.mutateAsync(id);
          }}
          onCreateGroup={async (p) => {
            await createGroupMut.mutateAsync(p);
          }}
          onUpdateGroup={async (id, p) => {
            await updateGroupMut.mutateAsync({ id, p });
          }}
          onDeleteGroup={async (id) => {
            await deleteGroupMut.mutateAsync(id);
          }}
        />
      ) : (
        <SystemStatusPanel
          status={statusQuery.data}
          statistics={statsQuery.data}
          isLoading={statusQuery.isLoading || statsQuery.isLoading}
          error={statusQuery.error}
          onRefresh={() => {
            void statusQuery.refetch();
            void statsQuery.refetch();
          }}
        />
      )}
    </div>
  );
}

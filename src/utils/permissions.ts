import type { AuthUser } from '../state/authStore';

export type ManageTab =
  | 'tags'
  | 'correspondents'
  | 'types'
  | 'paths'
  | 'fields'
  | 'views'
  | 'trash';

export type AdminTab = 'workflows' | 'mail' | 'access' | 'status';

const MANAGE_TAB_PERMISSIONS: Record<ManageTab, readonly string[]> = {
  tags: [
    'documents.view_tag',
    'documents.change_tag',
    'documents.add_tag',
    'documents.delete_tag',
  ],
  correspondents: [
    'documents.view_correspondent',
    'documents.change_correspondent',
    'documents.add_correspondent',
    'documents.delete_correspondent',
  ],
  types: [
    'documents.view_documenttype',
    'documents.change_documenttype',
    'documents.add_documenttype',
    'documents.delete_documenttype',
  ],
  paths: [
    'documents.view_storagepath',
    'documents.change_storagepath',
    'documents.add_storagepath',
    'documents.delete_storagepath',
  ],
  fields: [
    'documents.view_customfield',
    'documents.change_customfield',
    'documents.add_customfield',
    'documents.delete_customfield',
  ],
  views: [
    'documents.view_savedview',
    'documents.change_savedview',
    'documents.add_savedview',
    'documents.delete_savedview',
  ],
  trash: ['documents.delete_document'],
};

const ADMIN_TAB_PERMISSIONS: Record<AdminTab, readonly string[]> = {
  workflows: [
    'documents.view_workflow',
    'documents.change_workflow',
    'documents.add_workflow',
    'documents.delete_workflow',
  ],
  mail: [
    'paperless_mail.view_mailaccount',
    'paperless_mail.change_mailaccount',
    'paperless_mail.add_mailaccount',
    'paperless_mail.view_mailrule',
    'paperless_mail.change_mailrule',
    'paperless_mail.add_mailrule',
  ],
  access: [
    'auth.view_user',
    'auth.change_user',
    'auth.add_user',
    'auth.view_group',
    'auth.change_group',
    'auth.add_group',
  ],
  status: [],
};

export function hasAnyPermission(
  user: AuthUser | null,
  codes: readonly string[],
): boolean {
  if (!user) return false;
  if (user.isSuperuser) return true;
  if (codes.length === 0) return false;
  return codes.some((code) => user.permissions.includes(code));
}

export function canUpload(user: AuthUser | null): boolean {
  return hasAnyPermission(user, ['documents.add_document']);
}

export function canAccessManageTab(
  user: AuthUser | null,
  tab: ManageTab,
): boolean {
  return hasAnyPermission(user, MANAGE_TAB_PERMISSIONS[tab]);
}

export function canAccessManage(user: AuthUser | null): boolean {
  return (Object.keys(MANAGE_TAB_PERMISSIONS) as ManageTab[]).some((tab) =>
    canAccessManageTab(user, tab),
  );
}

export function canAccessAdminTab(
  user: AuthUser | null,
  tab: AdminTab,
): boolean {
  if (!user) return false;
  if (user.isSuperuser) return true;
  if (tab === 'status') return false;
  return hasAnyPermission(user, ADMIN_TAB_PERMISSIONS[tab]);
}

export function canAccessAdmin(user: AuthUser | null): boolean {
  return (Object.keys(ADMIN_TAB_PERMISSIONS) as AdminTab[]).some((tab) =>
    canAccessAdminTab(user, tab),
  );
}

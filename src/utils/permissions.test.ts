import { describe, expect, it } from 'vitest';
import type { AuthUser } from '../state/authStore';
import {
  canAccessAdmin,
  canAccessAdminTab,
  canAccessManage,
  canAccessManageTab,
  canUpload,
} from './permissions';

function makeUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 1,
    username: 'staff',
    displayName: 'Staff User',
    isSuperuser: false,
    permissions: [],
    ...overrides,
  };
}

describe('role-based permissions', () => {
  it('fails closed when user is null', () => {
    expect(canUpload(null)).toBe(false);
    expect(canAccessManage(null)).toBe(false);
    expect(canAccessAdmin(null)).toBe(false);
    expect(canAccessManageTab(null, 'tags')).toBe(false);
    expect(canAccessAdminTab(null, 'status')).toBe(false);
  });

  it('grants full access to superusers even when permissions array is empty', () => {
    const admin = makeUser({ isSuperuser: true, permissions: [] });
    expect(canUpload(admin)).toBe(true);
    expect(canAccessManage(admin)).toBe(true);
    expect(canAccessManageTab(admin, 'trash')).toBe(true);
    expect(canAccessAdmin(admin)).toBe(true);
    expect(canAccessAdminTab(admin, 'status')).toBe(true);
  });

  it('restricts read-only archive members from upload, manage, and administration', () => {
    const reader = makeUser({ permissions: ['documents.view_document'] });
    expect(canUpload(reader)).toBe(false);
    expect(canAccessManage(reader)).toBe(false);
    expect(canAccessAdmin(reader)).toBe(false);
  });

  it('grants granular upload and manage tab access based on Django codenames', () => {
    const curator = makeUser({
      permissions: ['documents.add_document', 'documents.change_tag'],
    });
    expect(canUpload(curator)).toBe(true);
    expect(canAccessManage(curator)).toBe(true);
    expect(canAccessManageTab(curator, 'tags')).toBe(true);
    expect(canAccessManageTab(curator, 'trash')).toBe(false);
    expect(canAccessAdmin(curator)).toBe(false);
  });

  it('grants delegated administration tabs without exposing superuser-only status', () => {
    const mailAdmin = makeUser({
      permissions: ['paperless_mail.view_mailaccount'],
    });
    expect(canAccessAdmin(mailAdmin)).toBe(true);
    expect(canAccessAdminTab(mailAdmin, 'mail')).toBe(true);
    expect(canAccessAdminTab(mailAdmin, 'access')).toBe(false);
    expect(canAccessAdminTab(mailAdmin, 'status')).toBe(false);
  });
});

import { useState, type FormEvent } from 'react';
import { Edit3, Mail, Plus, Trash2, X } from 'lucide-react';
import type {
  Correspondent,
  DocumentType,
  MailAccount,
  MailAccountRequest,
  MailRule,
  MailRuleRequest,
  Tag,
} from '../../api/types';
import { ErrorBanner } from '../ui/StateBlocks';

const IMAP_SECURITY_OPTIONS: Array<{
  value: MailAccount['imap_security'];
  label: string;
}> = [
  { value: 2, label: 'SSL / TLS (993)' },
  { value: 3, label: 'STARTTLS (143)' },
  { value: 1, label: 'No encryption' },
];

const MAIL_ACTIONS: Array<{ value: MailRule['action']; label: string }> = [
  { value: 3, label: 'Mark as read' },
  { value: 4, label: 'Flag message' },
  { value: 2, label: 'Move to folder' },
  { value: 5, label: 'Tag message' },
  { value: 1, label: 'Delete message' },
];

interface MailPanelProps {
  accounts: MailAccount[];
  rules: MailRule[];
  isLoading: boolean;
  error: unknown;
  tags: Tag[];
  correspondents: Correspondent[];
  documentTypes: DocumentType[];
  onCreateAccount: (payload: MailAccountRequest) => Promise<void>;
  onUpdateAccount: (
    id: number,
    payload: Partial<MailAccountRequest>,
  ) => Promise<void>;
  onDeleteAccount: (id: number) => Promise<void>;
  onCreateRule: (payload: MailRuleRequest) => Promise<void>;
  onUpdateRule: (id: number, payload: Partial<MailRuleRequest>) => Promise<void>;
  onDeleteRule: (id: number) => Promise<void>;
}

export function MailPanel({
  accounts,
  rules,
  isLoading,
  error,
  tags,
  correspondents,
  documentTypes,
  onCreateAccount,
  onUpdateAccount,
  onDeleteAccount,
  onCreateRule,
  onUpdateRule,
  onDeleteRule,
}: MailPanelProps) {
  const [showAccForm, setShowAccForm] = useState(false);
  const [editingAccId, setEditingAccId] = useState<number | null>(null);
  const [accName, setAccName] = useState('');
  const [imapServer, setImapServer] = useState('');
  const [imapPort, setImapPort] = useState(993);
  const [imapSecurity, setImapSecurity] =
    useState<MailAccount['imap_security']>(2);
  const [accUsername, setAccUsername] = useState('');
  const [accPassword, setAccPassword] = useState('');
  const [charset, setCharset] = useState('UTF-8');

  const [showRuleForm, setShowRuleForm] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<number | null>(null);
  const [ruleName, setRuleName] = useState('');
  const [ruleAccountId, setRuleAccountId] = useState<string>('');
  const [ruleEnabled, setRuleEnabled] = useState(true);
  const [ruleFolder, setRuleFolder] = useState('INBOX');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterAttachment, setFilterAttachment] = useState('');
  const [maximumAge, setMaximumAge] = useState(30);
  const [ruleAction, setRuleAction] = useState<MailRule['action']>(3);
  const [ruleActionParam, setRuleActionParam] = useState('');
  const [assignCorrespondent, setAssignCorrespondent] = useState('');
  const [assignDocType, setAssignDocType] = useState('');
  const [assignTags, setAssignTags] = useState<number[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [mutationError, setMutationError] = useState<unknown>(null);

  function openCreateAccount() {
    setEditingAccId(null);
    setAccName('');
    setImapServer('');
    setImapPort(993);
    setImapSecurity(2);
    setAccUsername('');
    setAccPassword('');
    setCharset('UTF-8');
    setMutationError(null);
    setShowAccForm(true);
  }

  function openEditAccount(acc: MailAccount) {
    setEditingAccId(acc.id);
    setAccName(acc.name);
    setImapServer(acc.imap_server);
    setImapPort(acc.imap_port);
    setImapSecurity(acc.imap_security);
    setAccUsername(acc.username);
    setAccPassword('');
    setCharset(acc.character_set || 'UTF-8');
    setMutationError(null);
    setShowAccForm(true);
  }

  async function submitAccount(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!accName.trim() || !imapServer.trim() || !accUsername.trim()) {
      setMutationError(new Error('Name, IMAP server, and username are required.'));
      return;
    }
    if (editingAccId === null && !accPassword) {
      setMutationError(new Error('Password or app token is required for new accounts.'));
      return;
    }

    setSubmitting(true);
    setMutationError(null);
    try {
      const base: MailAccountRequest = {
        name: accName.trim(),
        imap_server: imapServer.trim(),
        imap_port: imapPort,
        imap_security: imapSecurity,
        username: accUsername.trim(),
        character_set: charset.trim() || 'UTF-8',
        is_token: false,
      };
      if (accPassword) base.password = accPassword;

      if (editingAccId !== null) {
        await onUpdateAccount(editingAccId, base);
      } else {
        await onCreateAccount(base);
      }
      setShowAccForm(false);
      setEditingAccId(null);
      setAccPassword('');
    } catch (err) {
      setMutationError(err);
    } finally {
      setSubmitting(false);
    }
  }

  function openCreateRule() {
    setEditingRuleId(null);
    setRuleName('');
    setRuleAccountId(accounts[0] ? String(accounts[0].id) : '');
    setRuleEnabled(true);
    setRuleFolder('INBOX');
    setFilterFrom('');
    setFilterSubject('');
    setFilterAttachment('');
    setMaximumAge(30);
    setRuleAction(3);
    setRuleActionParam('');
    setAssignCorrespondent('');
    setAssignDocType('');
    setAssignTags([]);
    setMutationError(null);
    setShowRuleForm(true);
  }

  function openEditRule(rule: MailRule) {
    setEditingRuleId(rule.id);
    setRuleName(rule.name);
    setRuleAccountId(String(rule.account));
    setRuleEnabled(rule.enabled);
    setRuleFolder(rule.folder);
    setFilterFrom(rule.filter_from ?? '');
    setFilterSubject(rule.filter_subject ?? '');
    setFilterAttachment(rule.filter_attachment_filename_include ?? '');
    setMaximumAge(rule.maximum_age);
    setRuleAction(rule.action);
    setRuleActionParam(rule.action_parameter ?? '');
    setAssignCorrespondent(
      rule.assign_correspondent !== null ? String(rule.assign_correspondent) : '',
    );
    setAssignDocType(
      rule.assign_document_type !== null ? String(rule.assign_document_type) : '',
    );
    setAssignTags(rule.assign_tags ?? []);
    setMutationError(null);
    setShowRuleForm(true);
  }

  async function submitRule(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ruleName.trim() || !ruleAccountId) {
      setMutationError(new Error('Rule name and mail account are required.'));
      return;
    }

    const payload: MailRuleRequest = {
      name: ruleName.trim(),
      account: Number(ruleAccountId),
      enabled: ruleEnabled,
      folder: ruleFolder.trim() || 'INBOX',
      filter_from: filterFrom.trim() || null,
      filter_to: null,
      filter_subject: filterSubject.trim() || null,
      filter_body: null,
      filter_attachment_filename_include: filterAttachment.trim() || null,
      filter_attachment_filename_exclude: null,
      maximum_age: maximumAge,
      action: ruleAction,
      action_parameter: ruleActionParam.trim() || null,
      assign_title_from: 1,
      assign_tags: assignTags,
      assign_correspondent_from: assignCorrespondent ? 4 : 1,
      assign_correspondent: assignCorrespondent
        ? Number(assignCorrespondent)
        : null,
      assign_document_type: assignDocType ? Number(assignDocType) : null,
      attachment_type: 1,
      consumption_scope: 1,
      order: rules.length,
      stop_processing: false,
    };

    setSubmitting(true);
    setMutationError(null);
    try {
      if (editingRuleId !== null) {
        await onUpdateRule(editingRuleId, payload);
      } else {
        await onCreateRule(payload);
      }
      setShowRuleForm(false);
      setEditingRuleId(null);
    } catch (err) {
      setMutationError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {error ? (
        <ErrorBanner error={error} title="Unable to load mail settings" />
      ) : null}
      {mutationError ? (
        <ErrorBanner error={mutationError} title="Mail configuration error" />
      ) : null}

      <section aria-label="Mail accounts" className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-semibold text-fg">
              IMAP Mail Accounts
            </h2>
            <p className="text-xs text-muted">
              Connect shared inboxes (e.g. records@firm.co.ke) for automated ingestion.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateAccount}
            className="inline-flex min-h-[44px] items-center gap-2 rounded bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Mail Account</span>
          </button>
        </div>

        {showAccForm ? (
          <form
            onSubmit={submitAccount}
            className="space-y-4 rounded border border-primary/40 bg-surface p-5"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-display text-base font-semibold text-fg">
                {editingAccId !== null ? 'Edit Mail Account' : 'Add Mail Account'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAccForm(false)}
                aria-label="Close account form"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm text-muted hover:text-fg"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ma-name"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Account Label
                </label>
                <input
                  id="ma-name"
                  type="text"
                  required
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                />
              </div>
              <div>
                <label
                  htmlFor="ma-server"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  IMAP Server
                </label>
                <input
                  id="ma-server"
                  type="text"
                  required
                  value={imapServer}
                  onChange={(e) => setImapServer(e.target.value)}
                  placeholder="imap.gmail.com"
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                />
              </div>
              <div>
                <label
                  htmlFor="ma-port"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Port
                </label>
                <input
                  id="ma-port"
                  type="number"
                  required
                  value={imapPort}
                  onChange={(e) => setImapPort(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 font-mono text-sm text-fg"
                />
              </div>
              <div>
                <label
                  htmlFor="ma-sec"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Security
                </label>
                <select
                  id="ma-sec"
                  value={imapSecurity}
                  onChange={(e) =>
                    setImapSecurity(
                      Number(e.target.value) as MailAccount['imap_security'],
                    )
                  }
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                >
                  {IMAP_SECURITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="ma-user"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Username / Email
                </label>
                <input
                  id="ma-user"
                  type="text"
                  required
                  value={accUsername}
                  onChange={(e) => setAccUsername(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                />
              </div>
              <div>
                <label
                  htmlFor="ma-pass"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  {editingAccId !== null
                    ? 'Password (leave blank to keep current)'
                    : 'App Password'}
                </label>
                <input
                  id="ma-pass"
                  type="password"
                  value={accPassword}
                  onChange={(e) => setAccPassword(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-border pt-4">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] rounded bg-primary px-5 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
              >
                {submitting ? 'Saving…' : 'Save Account'}
              </button>
              <button
                type="button"
                onClick={() => setShowAccForm(false)}
                className="min-h-[44px] rounded border border-border bg-surface-elevated px-4 text-xs font-medium text-fg"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {isLoading ? (
          <div className="h-20 animate-pulse rounded border border-border bg-surface" />
        ) : accounts.length === 0 ? (
          <div className="rounded border border-border bg-surface px-4 py-8 text-center text-xs text-muted">
            No IMAP accounts configured.
          </div>
        ) : (
          <div className="divide-y divide-border rounded border border-border bg-surface-elevated">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted" aria-hidden="true" />
                    <span className="font-display text-sm font-semibold text-fg">
                      {acc.name}
                    </span>
                  </div>
                  <p className="mono-meta mt-0.5 text-[11px] text-muted">
                    {acc.username} · {acc.imap_server}:{acc.imap_port}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditAccount(acc)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteAccount(acc.id)}
                    aria-label={`Delete ${acc.name}`}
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

      <section aria-label="Mail rules" className="space-y-4 border-t border-border pt-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-semibold text-fg">
              Mail Ingestion Rules
            </h2>
            <p className="text-xs text-muted">
              Match incoming attachments by sender, subject, or filename and auto-file them.
            </p>
          </div>
          <button
            type="button"
            disabled={accounts.length === 0}
            onClick={openCreateRule}
            className="inline-flex min-h-[44px] items-center gap-2 rounded bg-primary px-4 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-45"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Mail Rule</span>
          </button>
        </div>

        {showRuleForm ? (
          <form
            onSubmit={submitRule}
            className="space-y-4 rounded border border-primary/40 bg-surface p-5"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-display text-base font-semibold text-fg">
                {editingRuleId !== null ? 'Edit Mail Rule' : 'Create Mail Rule'}
              </h3>
              <button
                type="button"
                onClick={() => setShowRuleForm(false)}
                aria-label="Close rule form"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm text-muted hover:text-fg"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="mr-name"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Rule Name
                </label>
                <input
                  id="mr-name"
                  type="text"
                  required
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                />
              </div>

              <div>
                <label
                  htmlFor="mr-account"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Mail Account
                </label>
                <select
                  id="mr-account"
                  value={ruleAccountId}
                  onChange={(e) => setRuleAccountId(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="mr-folder"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Mailbox Folder
                </label>
                <input
                  id="mr-folder"
                  type="text"
                  value={ruleFolder}
                  onChange={(e) => setRuleFolder(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 font-mono text-xs text-fg"
                />
              </div>

              <div>
                <label
                  htmlFor="mr-from"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Filter From
                </label>
                <input
                  id="mr-from"
                  type="text"
                  value={filterFrom}
                  onChange={(e) => setFilterFrom(e.target.value)}
                  placeholder="Optional sender filter"
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                />
              </div>

              <div>
                <label
                  htmlFor="mr-subject"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Filter Subject
                </label>
                <input
                  id="mr-subject"
                  type="text"
                  value={filterSubject}
                  onChange={(e) => setFilterSubject(e.target.value)}
                  placeholder="Optional subject keyword"
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                />
              </div>

              <div>
                <label
                  htmlFor="mr-attach"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Attachment Wildcard
                </label>
                <input
                  id="mr-attach"
                  type="text"
                  value={filterAttachment}
                  onChange={(e) => setFilterAttachment(e.target.value)}
                  placeholder="*.pdf"
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 font-mono text-xs text-fg"
                />
              </div>

              <div>
                <label
                  htmlFor="mr-age"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Max Age (Days)
                </label>
                <input
                  id="mr-age"
                  type="number"
                  min={0}
                  value={maximumAge}
                  onChange={(e) => setMaximumAge(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 font-mono text-sm text-fg"
                />
              </div>

              <div>
                <label
                  htmlFor="mr-action"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Post-Process Action
                </label>
                <select
                  id="mr-action"
                  value={ruleAction}
                  onChange={(e) =>
                    setRuleAction(Number(e.target.value) as MailRule['action'])
                  }
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                >
                  {MAIL_ACTIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>

              {ruleAction === 2 || ruleAction === 5 ? (
                <div>
                  <label
                    htmlFor="mr-action-param"
                    className="mono-meta mb-1 block text-[10px] text-muted"
                  >
                    {ruleAction === 2 ? 'Target Folder' : 'Target Mail Tag'}
                  </label>
                  <input
                    id="mr-action-param"
                    type="text"
                    value={ruleActionParam}
                    onChange={(e) => setRuleActionParam(e.target.value)}
                    className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                  />
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="mr-correspondent"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Assign Correspondent
                </label>
                <select
                  id="mr-correspondent"
                  value={assignCorrespondent}
                  onChange={(e) => setAssignCorrespondent(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                >
                  <option value="">Auto / From email</option>
                  {correspondents.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="mr-type"
                  className="mono-meta mb-1 block text-[10px] text-muted"
                >
                  Assign Document Type
                </label>
                <select
                  id="mr-type"
                  value={assignDocType}
                  onChange={(e) => setAssignDocType(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-input-border bg-bg px-3 text-sm text-fg"
                >
                  <option value="">Auto-detect</option>
                  {documentTypes.map((dt) => (
                    <option key={dt.id} value={dt.id}>
                      {dt.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => {
                  const active = assignTags.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setAssignTags((prev) =>
                          prev.includes(tag.id)
                            ? prev.filter((id) => id !== tag.id)
                            : [...prev, tag.id],
                        )
                      }
                      className={[
                        'mono-meta min-h-[34px] rounded-sm border px-2.5 text-[10px]',
                        active
                          ? 'border-primary bg-primary-tint text-[var(--brand-accent-text)]'
                          : 'border-border bg-bg text-muted',
                      ].join(' ')}
                    >
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs text-fg">
              <input
                type="checkbox"
                checked={ruleEnabled}
                onChange={(e) => setRuleEnabled(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              <span>Rule enabled</span>
            </label>

            <div className="flex items-center gap-2 border-t border-border pt-4">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] rounded bg-primary px-5 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-50"
              >
                {submitting ? 'Saving…' : 'Save Mail Rule'}
              </button>
              <button
                type="button"
                onClick={() => setShowRuleForm(false)}
                className="min-h-[44px] rounded border border-border bg-surface-elevated px-4 text-xs font-medium text-fg"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {isLoading ? (
          <div className="h-20 animate-pulse rounded border border-border bg-surface" />
        ) : rules.length === 0 ? (
          <div className="rounded border border-border bg-surface px-4 py-8 text-center text-xs text-muted">
            No mail rules configured.
          </div>
        ) : (
          <div className="divide-y divide-border rounded border border-border bg-surface-elevated">
            {rules.map((rule) => {
              const accountName =
                accounts.find((a) => a.id === rule.account)?.name ??
                `Account #${rule.account}`;
              return (
                <div
                  key={rule.id}
                  className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-semibold text-fg">
                        {rule.name}
                      </span>
                      <span
                        className={[
                          'mono-meta rounded-sm px-1.5 py-0.5 text-[10px]',
                          rule.enabled
                            ? 'bg-success/15 text-success'
                            : 'bg-surface text-muted',
                        ].join(' ')}
                      >
                        {rule.enabled ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                    <p className="mono-meta mt-0.5 text-[11px] text-muted">
                      {accountName} · Folder: {rule.folder} · Max age:{' '}
                      {rule.maximum_age}d
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateRule(rule.id, { enabled: !rule.enabled })
                      }
                      className="min-h-[38px] rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg"
                    >
                      {rule.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditRule(rule)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-xs font-medium text-fg hover:bg-bg"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteRule(rule.id)}
                      aria-label={`Delete ${rule.name}`}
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
    </div>
  );
}

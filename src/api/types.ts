export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  all?: number[];
  results: T[];
}

export interface PermissionSet {
  users: number[];
  groups: number[];
}

export interface DocumentPermissions {
  view: PermissionSet;
  change: PermissionSet;
}

export interface CustomFieldInstance {
  field: number;
  value: string | number | boolean | string[] | number[] | null;
}

export interface BasicUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
}

export interface DocumentNote {
  id: number;
  note: string;
  format?: string;
  created: string;
  user: BasicUser | null;
}

export interface Document {
  id: number;
  correspondent: number | null;
  document_type: number | null;
  storage_path: number | null;
  title: string;
  content: string;
  tags: number[];
  created: string;
  created_date: string;
  modified: string;
  added: string;
  deleted_at: string | null;
  archive_serial_number: number | null;
  original_file_name: string | null;
  archived_file_name: string | null;
  duplicate_documents: number[];
  owner: number | null;
  permissions?: DocumentPermissions;
  user_can_change: boolean;
  is_shared_by_requester: boolean;
  notes: DocumentNote[];
  custom_fields: CustomFieldInstance[];
  page_count: number | null;
  mime_type: string;
  root_document?: number | null;
  versions?: unknown[];
}

export interface PatchedDocumentRequest {
  title?: string;
  archive_serial_number?: number | null;
  created_date?: string;
  correspondent?: number | null;
  document_type?: number | null;
  storage_path?: number | null;
  tags?: number[];
  custom_fields?: CustomFieldInstance[];
  owner?: number | null;
  set_permissions?: DocumentPermissions;
}

export interface AuditLogEntry {
  id: number;
  timestamp: string;
  action: string;
  changes: Record<string, unknown>;
  actor: {
    id: number;
    username: string;
  } | null;
}

export type MatchingAlgorithm = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Tag {
  id: number;
  slug: string;
  name: string;
  color: string;
  text_color: string;
  match: string;
  matching_algorithm: MatchingAlgorithm;
  is_insensitive: boolean;
  is_inbox_tag: boolean;
  document_count: number;
  parent: number | null;
}

export interface Correspondent {
  id: number;
  slug: string;
  name: string;
  match: string;
  matching_algorithm: MatchingAlgorithm;
  is_insensitive: boolean;
  document_count: number;
  last_correspondence?: string | null;
}

export interface DocumentType {
  id: number;
  slug: string;
  name: string;
  match: string;
  matching_algorithm: MatchingAlgorithm;
  is_insensitive: boolean;
  document_count: number;
}

export interface StoragePath {
  id: number;
  slug: string;
  name: string;
  path: string;
  match: string;
  matching_algorithm: MatchingAlgorithm;
  is_insensitive: boolean;
  document_count: number;
}

export type CustomFieldDataType =
  | 'string'
  | 'url'
  | 'date'
  | 'boolean'
  | 'integer'
  | 'float'
  | 'monetary'
  | 'documentlink'
  | 'select'
  | 'longtext';

export interface CustomField {
  id: number;
  name: string;
  data_type: CustomFieldDataType;
  extra_data: {
    select_options?: Array<{ id: string; label: string }>;
    default_currency?: string | null;
  } | null;
  document_count: number;
}

export interface UserSummary {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  groups?: number[];
  user_permissions?: string[];
  inherited_permissions?: string[];
  is_mfa_enabled?: boolean;
}

export interface GroupSummary {
  id: number;
  name: string;
  permissions?: string[];
}

export interface UiSettingsResponse {
  id: number;
  settings: Record<string, unknown> | null;
  display_name?: string;
  user?: {
    id: number;
    username: string;
    is_superuser?: boolean;
    first_name?: string;
    last_name?: string;
  };
  permissions?: string[];
}

export interface ProfileResponse {
  email: string;
  first_name: string;
  last_name: string;
  has_usable_password: boolean;
  is_mfa_enabled: boolean;
}

export type TaskStatus =
  | 'pending'
  | 'started'
  | 'success'
  | 'failure'
  | 'revoked';

export interface TaskItem {
  id: number;
  task_id: string;
  task_type: string;
  task_type_display: string;
  trigger_source: string;
  trigger_source_display: string;
  status: TaskStatus;
  status_display: string;
  date_created: string;
  date_started: string | null;
  date_done: string | null;
  duration_seconds: number | null;
  wait_time_seconds: number | null;
  input_data: Record<string, unknown> | null;
  result_data: Record<string, unknown> | string | null;
  related_document_ids: number[];
  acknowledged: boolean;
  owner: number | null;
}

export interface SavedViewFilterRule {
  rule_type: number;
  value: string | null;
}

export interface SavedView {
  id: number;
  name: string;
  sort_field: string | null;
  sort_reverse: boolean;
  filter_rules: SavedViewFilterRule[];
  page_size: number | null;
  owner: number | null;
}

export interface SavedViewCreateRequest {
  name: string;
  show_on_dashboard?: boolean;
  show_in_sidebar?: boolean;
  sort_field?: string | null;
  sort_reverse?: boolean;
  filter_rules: SavedViewFilterRule[];
  page_size?: number | null;
}

export type BulkEditMethod =
  | 'set_correspondent'
  | 'set_document_type'
  | 'set_storage_path'
  | 'add_tag'
  | 'remove_tag'
  | 'modify_tags'
  | 'delete'
  | 'rotate'
  | 'merge';

export interface BulkEditRequest {
  documents: number[];
  method: BulkEditMethod;
  parameters?: Record<string, unknown>;
  from_webui?: boolean;
}

export interface BulkEditResult {
  result: string;
  task_id: string;
}

export interface BulkDownloadRequest {
  documents: number[];
  content?: 'archive' | 'originals' | 'both';
  compression?: 'none' | 'deflated' | 'bzip2' | 'lzma';
  follow_formatting?: boolean;
}

export interface WorkflowTrigger {
  id?: number | null;
  sources: number[];
  type: 1 | 2 | 3 | 4 | 5;
  filter_path?: string | null;
  filter_filename?: string | null;
  filter_mailrule?: number | null;
  matching_algorithm: 0 | 1 | 2 | 3 | 4 | 5;
  match: string;
  is_insensitive: boolean;
  filter_has_tags?: number[];
  filter_has_all_tags?: number[];
}

export interface WorkflowAction {
  id?: number | null;
  type: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  assign_title?: string | null;
  assign_tags?: number[];
  assign_correspondent?: number | null;
  assign_document_type?: number | null;
  assign_storage_path?: number | null;
  assign_owner?: number | null;
}

export interface Workflow {
  id: number;
  name: string;
  order: number;
  enabled: boolean;
  triggers: WorkflowTrigger[];
  actions: WorkflowAction[];
}

export interface WorkflowRequest {
  name: string;
  order: number;
  enabled: boolean;
  triggers: WorkflowTrigger[];
  actions: WorkflowAction[];
}

export interface MailAccount {
  id: number;
  name: string;
  imap_server: string;
  imap_port: number;
  imap_security: 1 | 2 | 3;
  username: string;
  password?: string;
  character_set: string;
  is_token: boolean;
  account_type?: number;
}

export interface MailAccountRequest {
  name: string;
  imap_server: string;
  imap_port: number;
  imap_security: 1 | 2 | 3;
  username: string;
  password?: string;
  character_set: string;
  is_token: boolean;
}

export interface MailRule {
  id: number;
  name: string;
  account: number;
  enabled: boolean;
  folder: string;
  filter_from: string | null;
  filter_to: string | null;
  filter_subject: string | null;
  filter_body: string | null;
  filter_attachment_filename_include: string | null;
  filter_attachment_filename_exclude: string | null;
  maximum_age: number;
  action: 1 | 2 | 3 | 4 | 5;
  action_parameter: string | null;
  assign_title_from: number;
  assign_tags: number[];
  assign_correspondent_from: number;
  assign_correspondent: number | null;
  assign_document_type: number | null;
  attachment_type: 1 | 2;
  consumption_scope: 1 | 2 | 3;
  order: number;
  stop_processing: boolean;
}

export interface MailRuleRequest {
  name: string;
  account: number;
  enabled: boolean;
  folder: string;
  filter_from: string | null;
  filter_to: string | null;
  filter_subject: string | null;
  filter_body: string | null;
  filter_attachment_filename_include: string | null;
  filter_attachment_filename_exclude: string | null;
  maximum_age: number;
  action: 1 | 2 | 3 | 4 | 5;
  action_parameter: string | null;
  assign_title_from: number;
  assign_tags: number[];
  assign_correspondent_from: number;
  assign_correspondent: number | null;
  assign_document_type: number | null;
  attachment_type: 1 | 2;
  consumption_scope: 1 | 2 | 3;
  order: number;
  stop_processing: boolean;
}

export interface UserWriteRequest {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  password?: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  groups: number[];
  user_permissions: string[];
}

export interface GroupWriteRequest {
  name: string;
  permissions: string[];
}

export interface SystemStatus {
  pngx_version: string;
  server_os: string;
  install_type: string;
  storage: {
    total: number;
    available: number;
  };
  database: {
    type: string;
    url: string;
    status: string;
    error: string;
    migration_status?: {
      latest_migration: string;
      unapplied_migrations: string[];
    };
  };
  tasks: {
    redis_status: string;
    redis_error: string;
    celery_status: string;
    summary: {
      days: number;
      total_count: number;
      pending_count: number;
      success_count: number;
      failure_count: number;
    };
  };
  index: {
    status: string;
    error: string;
    last_modified: string | null;
  };
  classifier: {
    status: string;
    error: string;
    last_trained: string | null;
  };
  sanity_check: {
    status: string;
    error: string;
    last_run: string | null;
  };
}

export interface SystemStatistics {
  documents_total: number;
  documents_inbox: number;
  inbox_tag?: number | null;
  document_file_type_counts?: Array<{ mime_type: string; mime_type_count: number }>;
  character_count?: number;
  tag_count?: number;
  correspondent_count?: number;
  document_type_count?: number;
  storage_path_count?: number;
}



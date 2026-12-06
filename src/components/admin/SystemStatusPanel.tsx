import { Activity, Database, HardDrive, RefreshCw } from 'lucide-react';
import type { SystemStatistics, SystemStatus } from '../../api/types';
import { formatDateTime } from '../../utils/records';
import { ErrorBanner } from '../ui/StateBlocks';

interface SystemStatusPanelProps {
  status: SystemStatus | undefined;
  statistics: SystemStatistics | undefined;
  isLoading: boolean;
  error: unknown;
  onRefresh: () => void;
}

function formatMetricBytes(bytes: number): string {
  if (bytes >= 1_000_000_000) {
    return `${(bytes / 1_000_000_000).toFixed(2)} GB`;
  }
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

function statusTone(statusValue: string | undefined): string {
  const normalized = (statusValue ?? '').toUpperCase();
  if (normalized === 'OK') return 'bg-success/15 text-success';
  if (normalized === 'WARNING') return 'bg-warning/15 text-warning';
  if (normalized === 'ERROR') return 'bg-danger/15 text-danger';
  return 'bg-surface text-muted';
}

export function SystemStatusPanel({
  status,
  statistics,
  isLoading,
  error,
  onRefresh,
}: SystemStatusPanelProps) {
  if (error) {
    return (
      <ErrorBanner
        error={error}
        title="Unable to read system telemetry"
        onRetry={onRefresh}
      />
    );
  }

  if (isLoading || !status) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-32 animate-pulse rounded border border-border bg-surface"
          />
        ))}
      </div>
    );
  }

  const usedBytes = Math.max(0, status.storage.total - status.storage.available);
  const usedPct =
    status.storage.total > 0
      ? Math.min(100, Math.round((usedBytes / status.storage.total) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mono-meta text-[11px] text-muted">
            Engine {status.pngx_version} · {status.install_type} · {status.server_os}
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-sm border border-border bg-surface-elevated px-3.5 text-xs font-medium text-fg hover:bg-surface"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh telemetry</span>
        </button>
      </div>

      {statistics ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Records', value: statistics.documents_total.toLocaleString() },
            { label: 'Inbox Queue', value: statistics.documents_inbox.toLocaleString() },
            {
              label: 'Indexed Chars',
              value: (statistics.character_count ?? 0).toLocaleString(),
            },
            { label: 'Tags', value: (statistics.tag_count ?? 0).toLocaleString() },
            {
              label: 'Correspondents',
              value: (statistics.correspondent_count ?? 0).toLocaleString(),
            },
            {
              label: 'Document Types',
              value: (statistics.document_type_count ?? 0).toLocaleString(),
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded border border-border bg-surface-elevated p-4"
            >
              <p className="mono-meta text-[10px] text-muted">{stat.label}</p>
              <p className="mt-1 font-display text-xl font-semibold text-fg">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded border border-border bg-surface-elevated p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-muted" aria-hidden="true" />
              <h3 className="mono-meta text-[11px] font-medium text-fg">
                Archive Storage
              </h3>
            </div>
            <span className="mono-meta text-[11px] text-muted">
              {usedPct}% used
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-sm bg-surface">
            <div
              className="h-full bg-primary"
              style={{ width: `${usedPct}%` }}
            />
          </div>
          <p className="mono-meta mt-2.5 text-[11px] text-muted">
            {formatMetricBytes(usedBytes)} used ·{' '}
            {formatMetricBytes(status.storage.available)} available of{' '}
            {formatMetricBytes(status.storage.total)}
          </p>
        </div>

        <div className="rounded border border-border bg-surface-elevated p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-muted" aria-hidden="true" />
              <h3 className="mono-meta text-[11px] font-medium text-fg">
                Database Engine
              </h3>
            </div>
            <span
              className={`mono-meta rounded-sm px-2 py-0.5 text-[10px] ${statusTone(status.database.status)}`}
            >
              {status.database.status}
            </span>
          </div>
          <p className="mono-meta mt-3 text-[11px] text-fg">
            {status.database.type}
          </p>
          {status.database.migration_status ? (
            <p className="mono-meta mt-1 text-[10px] text-muted">
              Latest migration: {status.database.migration_status.latest_migration} ·{' '}
              {status.database.migration_status.unapplied_migrations.length} pending
            </p>
          ) : null}
          {status.database.error ? (
            <p className="mt-2 text-xs text-danger">{status.database.error}</p>
          ) : null}
        </div>

        <div className="rounded border border-border bg-surface-elevated p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-muted" aria-hidden="true" />
              <h3 className="mono-meta text-[11px] font-medium text-fg">
                Background Workers &amp; Queue
              </h3>
            </div>
            <span
              className={`mono-meta rounded-sm px-2 py-0.5 text-[10px] ${statusTone(status.tasks.celery_status)}`}
            >
              Workers: {status.tasks.celery_status}
            </span>
          </div>
          <p className="mono-meta mt-3 text-[11px] text-muted">
            Broker: {status.tasks.redis_status} · Last{' '}
            {status.tasks.summary.days}d: {status.tasks.summary.total_count} tasks (
            {status.tasks.summary.success_count} ok,{' '}
            {status.tasks.summary.pending_count} pending,{' '}
            {status.tasks.summary.failure_count} failed)
          </p>
        </div>

        <div className="rounded border border-border bg-surface-elevated p-5">
          <h3 className="mono-meta text-[11px] font-medium text-fg">
            Search Index, Classifier &amp; Integrity
          </h3>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-muted">Full-Text Search Index</dt>
              <dd className="flex items-center gap-2">
                <span className="mono-meta text-[10px] text-muted">
                  {formatDateTime(status.index.last_modified)}
                </span>
                <span
                  className={`mono-meta rounded-sm px-2 py-0.5 text-[10px] ${statusTone(status.index.status)}`}
                >
                  {status.index.status}
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">Auto-Classifier</dt>
              <dd className="flex items-center gap-2">
                <span className="mono-meta text-[10px] text-muted">
                  {formatDateTime(status.classifier.last_trained)}
                </span>
                <span
                  className={`mono-meta rounded-sm px-2 py-0.5 text-[10px] ${statusTone(status.classifier.status)}`}
                >
                  {status.classifier.status}
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">Integrity Sanity Check</dt>
              <dd className="flex items-center gap-2">
                <span className="mono-meta text-[10px] text-muted">
                  {formatDateTime(status.sanity_check.last_run)}
                </span>
                <span
                  className={`mono-meta rounded-sm px-2 py-0.5 text-[10px] ${statusTone(status.sanity_check.status)}`}
                >
                  {status.sanity_check.status}
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

import { AlertCircle, FileSearch, RefreshCw, ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { ApiError } from '../../api/client';

export function DocumentListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading records"
      className="divide-y divide-border rounded border border-border bg-surface-elevated"
    >
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between gap-4 px-5 py-4"
        >
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="h-4 w-2/3 animate-pulse rounded-sm bg-surface" />
            <div className="h-3 w-1/3 animate-pulse rounded-sm bg-surface" />
          </div>
          <div className="h-6 w-28 shrink-0 animate-pulse rounded-sm bg-surface" />
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading record workspace"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      <div className="h-[70vh] rounded border border-border bg-surface animate-pulse lg:col-span-7" />
      <div className="space-y-4 rounded border border-border bg-surface-elevated p-6 lg:col-span-5">
        <div className="h-6 w-3/4 animate-pulse rounded-sm bg-surface" />
        <div className="h-10 w-full animate-pulse rounded-sm bg-surface" />
        <div className="h-10 w-full animate-pulse rounded-sm bg-surface" />
        <div className="h-10 w-2/3 animate-pulse rounded-sm bg-surface" />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded border border-border bg-surface px-6 py-16 text-center">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded border border-border bg-surface-elevated text-muted">
        <FileSearch className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="font-display text-lg font-semibold text-fg">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorBanner({
  error,
  title,
  onRetry,
}: {
  error: unknown;
  title?: string;
  onRetry?: () => void;
}) {
  const isForbidden = error instanceof ApiError && error.status === 403;
  const message =
    error instanceof ApiError
      ? isForbidden
        ? 'You do not have permission to view or modify this record.'
        : error.detail
      : error instanceof Error
        ? error.message
        : 'Unable to complete request. Please try again.';

  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded border border-danger/40 bg-danger/5 px-4 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        {isForbidden ? (
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-danger"
            aria-hidden="true"
          />
        ) : (
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-danger"
            aria-hidden="true"
          />
        )}
        <div>
          <p className="font-medium text-fg">
            {title ?? (isForbidden ? 'Access restricted' : 'Request failed')}
          </p>
          <p className="mt-0.5 text-muted">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded border border-border bg-surface-elevated px-3.5 text-xs font-medium text-fg transition-colors hover:bg-surface"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </button>
      ) : null}
    </div>
  );
}

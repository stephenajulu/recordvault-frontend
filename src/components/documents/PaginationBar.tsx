import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  page: number;
  pageSize: number;
  totalCount: number;
  hasNext: boolean;
  hasPrevious: boolean;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
}

export function PaginationBar({
  page,
  pageSize,
  totalCount,
  hasNext,
  hasPrevious,
  onPageChange,
  onPageSizeChange,
}: PaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startItem = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(totalCount, page * pageSize);

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-border pt-4 sm:flex-row">
      <div className="flex items-center gap-3">
        <span className="mono-meta text-[11px] text-muted">
          Showing {startItem.toLocaleString()}–{endItem.toLocaleString()} of{' '}
          {totalCount.toLocaleString()}
        </span>
        <label className="flex items-center gap-1.5 text-xs text-muted">
          <span className="mono-meta text-[10px]">Rows:</span>
          <select
            aria-label="Records per page"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="min-h-[36px] rounded-sm border border-border bg-surface-elevated px-2 text-xs text-fg focus:border-primary focus:outline-none"
          >
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </label>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={!hasPrevious || page <= 1}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-border bg-surface-elevated px-3.5 text-xs font-medium text-fg transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </button>
        <span className="mono-meta px-2 text-[11px] text-muted">
          Page {page} / {totalPages.toLocaleString()}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={!hasNext}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-border bg-surface-elevated px-3.5 text-xs font-medium text-fg transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-45"
        >
          Next
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

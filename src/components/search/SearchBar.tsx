import { useEffect, useRef, useState, type FormEvent } from 'react';
import { History, Search, SlidersHorizontal, X } from 'lucide-react';

interface SearchBarProps {
  query: string;
  recentQueries: string[];
  filtersOpen: boolean;
  activeFilterCount: number;
  hasActiveFilters: boolean;
  onToggleFilters: () => void;
  onSubmitQuery: (query: string) => void;
  onClearAll: () => void;
  onClearRecent: () => void;
}

export function SearchBar({
  query,
  recentQueries,
  filtersOpen,
  activeFilterCount,
  hasActiveFilters,
  onToggleFilters,
  onSubmitQuery,
  onClearAll,
  onClearRecent,
}: SearchBarProps) {
  const [draft, setDraft] = useState(query);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(query);
  }, [query]);

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onSubmitQuery(draft.trim());
  }

  return (
    <section aria-label="Search records" className="mx-auto w-full max-w-4xl">
      <form onSubmit={handleFormSubmit} role="search" className="relative">
        <label htmlFor="archive-search-input" className="sr-only">
          Search records by title, OCR text, reference number, or topic
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="archive-search-input"
              type="search"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && draft.length > 0) {
                  setDraft('');
                  onSubmitQuery('');
                }
              }}
              placeholder='Search records (e.g. "lease agreement 2019", "audit", "personnel")'
              className="min-h-[48px] w-full rounded border border-input-border bg-surface-elevated pl-10 pr-20 text-sm text-fg placeholder:text-muted focus:border-primary focus:outline-none"
            />
            <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
              {draft.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setDraft('');
                    onSubmitQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-muted hover:bg-surface hover:text-fg"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <kbd className="mono-meta hidden rounded-sm border border-border bg-surface px-1.5 py-0.5 text-[10px] text-muted sm:inline-block">
                  /
                </kbd>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded bg-primary px-5 text-sm font-medium text-white transition-colors hover:bg-primary-hover sm:flex-none"
            >
              Search
            </button>
            <button
              type="button"
              onClick={onToggleFilters}
              aria-expanded={filtersOpen}
              aria-controls="archive-filter-drawer"
              className={[
                'inline-flex min-h-[48px] items-center justify-center gap-2 rounded border px-3.5 text-xs font-medium transition-colors',
                filtersOpen
                  ? 'border-primary bg-primary-tint text-[var(--brand-accent-text)]'
                  : 'border-border bg-surface-elevated text-fg hover:bg-surface',
              ].join(' ')}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Filters</span>
              {activeFilterCount > 0 ? (
                <span className="mono-meta rounded-sm bg-primary-tint px-1.5 py-0.5 text-[10px] font-medium text-[var(--brand-accent-text)]">
                  {activeFilterCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </form>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {recentQueries.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mono-meta inline-flex items-center gap-1 text-[10px] text-muted">
              <History className="h-3 w-3" aria-hidden="true" />
              Recent:
            </span>
            {recentQueries.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setDraft(q);
                  onSubmitQuery(q);
                }}
                className="min-h-[32px] rounded-sm border border-border bg-surface px-2.5 text-xs text-fg transition-colors hover:border-primary hover:text-[var(--brand-accent-text)]"
              >
                {q}
              </button>
            ))}
            <button
              type="button"
              onClick={onClearRecent}
              className="mono-meta min-h-[32px] px-1.5 text-[10px] text-muted hover:text-fg"
            >
              Clear
            </button>
          </div>
        ) : (
          <span />
        )}

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={() => {
              setDraft('');
              onClearAll();
            }}
            className="mono-meta min-h-[32px] text-[11px] text-[var(--brand-accent-text)] hover:underline"
          >
            Reset search &amp; filters
          </button>
        ) : null}
      </div>
    </section>
  );
}

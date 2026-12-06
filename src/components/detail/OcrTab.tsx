import { useMemo, useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';

interface OcrTabProps {
  content: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function OcrTab({ content }: OcrTabProps) {
  const [needle, setNeedle] = useState('');
  const [copied, setCopied] = useState(false);

  const trimmedNeedle = needle.trim();

  const { segments, matchCount } = useMemo(() => {
    if (!trimmedNeedle || !content) {
      return { segments: [content], matchCount: 0 };
    }
    const regex = new RegExp(`(${escapeRegExp(trimmedNeedle)})`, 'gi');
    const parts = content.split(regex);
    let count = 0;
    for (let i = 1; i < parts.length; i += 2) {
      count += 1;
    }
    return { segments: parts, matchCount: count };
  }, [content, trimmedNeedle]);

  async function handleCopy() {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in non-HTTPS contexts.
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search extracted OCR text"
            value={needle}
            onChange={(e) => setNeedle(e.target.value)}
            placeholder="Find within extracted text…"
            className="min-h-[44px] w-full rounded border border-input-border bg-bg pl-9 pr-3 text-sm text-fg placeholder:text-muted focus:border-primary focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          disabled={!content}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded border border-border bg-surface-elevated px-3.5 text-xs font-medium text-fg hover:bg-surface disabled:opacity-50"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-success" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span>Copy text</span>
            </>
          )}
        </button>
      </div>

      {trimmedNeedle ? (
        <p className="mono-meta text-[11px] text-muted">
          {matchCount} {matchCount === 1 ? 'match' : 'matches'} for &ldquo;
          {trimmedNeedle}&rdquo;
        </p>
      ) : null}

      {!content || content.trim().length === 0 ? (
        <div className="rounded border border-border bg-surface px-4 py-10 text-center text-sm text-muted">
          No extracted OCR text is available for this record.
        </div>
      ) : (
        <pre className="max-h-[58vh] overflow-auto whitespace-pre-wrap rounded border border-border bg-surface p-4 font-mono text-xs leading-relaxed text-fg">
          {segments.map((part, idx) =>
            trimmedNeedle && idx % 2 === 1 ? (
              <mark
                key={idx}
                className="rounded-sm bg-warning/30 px-0.5 text-fg"
              >
                {part}
              </mark>
            ) : (
              part
            ),
          )}
        </pre>
      )}
    </div>
  );
}

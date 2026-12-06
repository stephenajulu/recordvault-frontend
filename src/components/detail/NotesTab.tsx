import { useState, type FormEvent } from 'react';
import { MessageSquarePlus, Trash2 } from 'lucide-react';
import type { DocumentNote } from '../../api/types';
import { formatDateTime } from '../../utils/records';
import { ErrorBanner } from '../ui/StateBlocks';

interface NotesTabProps {
  notes: DocumentNote[];
  isLoading: boolean;
  error: unknown;
  canEdit: boolean;
  onAddNote: (noteText: string) => Promise<void>;
  onDeleteNote: (noteId: number) => Promise<void>;
  onRetry: () => void;
}

export function NotesTab({
  notes,
  isLoading,
  error,
  canEdit,
  onAddNote,
  onDeleteNote,
  onRetry,
}: NotesTabProps) {
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [mutationError, setMutationError] = useState<unknown>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setSubmitting(true);
    setMutationError(null);
    try {
      await onAddNote(trimmed);
      setDraft('');
    } catch (err) {
      setMutationError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(noteId: number) {
    setDeletingId(noteId);
    setMutationError(null);
    try {
      await onDeleteNote(noteId);
    } catch (err) {
      setMutationError(err);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {mutationError ? (
        <ErrorBanner error={mutationError} title="Note action failed" />
      ) : null}

      {canEdit ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <label
            htmlFor="new-record-note"
            className="mono-meta block text-[10px] text-muted"
          >
            Add Record Note
          </label>
          <textarea
            id="new-record-note"
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={submitting}
            placeholder="Record review remarks, custody notes, or follow-up instructions…"
            className="w-full rounded border border-input-border bg-bg p-3 text-sm text-fg placeholder:text-muted focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting || draft.trim().length === 0}
            className="inline-flex min-h-[44px] items-center gap-2 rounded bg-primary px-4 text-xs font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Adding note…' : 'Add note'}</span>
          </button>
        </form>
      ) : null}

      {error ? (
        <ErrorBanner
          error={error}
          title="Unable to load notes"
          onRetry={onRetry}
        />
      ) : isLoading ? (
        <div className="space-y-3">
          <div className="h-20 animate-pulse rounded border border-border bg-surface" />
          <div className="h-20 animate-pulse rounded border border-border bg-surface" />
        </div>
      ) : notes.length === 0 ? (
        <div className="rounded border border-border bg-surface px-4 py-8 text-center text-sm text-muted">
          No notes have been recorded for this document yet.
        </div>
      ) : (
        <ul className="divide-y divide-border rounded border border-border bg-bg">
          {notes.map((entry) => {
            const author = entry.user
              ? `${entry.user.first_name} ${entry.user.last_name}`.trim() ||
                entry.user.username
              : 'System';
            return (
              <li key={entry.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="mono-meta text-[10px] text-muted">
                    {author} · {formatDateTime(entry.created)}
                  </div>
                  {canEdit ? (
                    <button
                      type="button"
                      disabled={deletingId === entry.id}
                      onClick={() => void handleDelete(entry.id)}
                      aria-label="Delete note"
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-sm text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-fg">
                  {entry.note}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

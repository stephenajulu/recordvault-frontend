import { useRef } from 'react';
import { useWindowVirtualizer } from '@tanstack/react-virtual';
import type {
  Correspondent,
  CustomField,
  Document,
  DocumentType,
  Tag,
} from '../../api/types';
import { DocumentRow } from './DocumentRow';

interface DocumentListProps {
  documents: Document[];
  documentTypeMap: Map<number, DocumentType>;
  correspondentMap: Map<number, Correspondent>;
  tagMap: Map<number, Tag>;
  customFields: CustomField[];
  configuredRefField: string;
  returnTo: string;
  selectedIds?: Set<number>;
  onToggleSelect?: (id: number) => void;
}

export function DocumentList({
  documents,
  documentTypeMap,
  correspondentMap,
  tagMap,
  customFields,
  configuredRefField,
  returnTo,
  selectedIds,
  onToggleSelect,
}: DocumentListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const selectable = Boolean(selectedIds && onToggleSelect);

  const virtualizer = useWindowVirtualizer({
    count: documents.length,
    estimateSize: () => 74,
    overscan: 8,
    scrollMargin: listRef.current?.offsetTop ?? 0,
  });

  function handleRowKeyDown(e: React.KeyboardEvent<HTMLAnchorElement>) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const container = listRef.current;
    if (!container) return;
    const rows = Array.from(
      container.querySelectorAll<HTMLAnchorElement>('a[data-doc-row="true"]'),
    );
    const currentIdx = rows.indexOf(e.currentTarget);
    if (currentIdx === -1) return;

    const nextIdx =
      e.key === 'ArrowDown'
        ? Math.min(rows.length - 1, currentIdx + 1)
        : Math.max(0, currentIdx - 1);

    if (nextIdx !== currentIdx) {
      e.preventDefault();
      rows[nextIdx]?.focus();
    }
  }

  return (
    <div
      ref={listRef}
      role="region"
      aria-label="Records list"
      className="rounded border border-border bg-surface-elevated"
    >
      <div
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          position: 'relative',
          width: '100%',
        }}
      >
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const doc = documents[virtualRow.index];
          if (!doc) return null;
          const isLast = virtualRow.index === documents.length - 1;

          return (
            <div
              key={doc.id}
              data-index={virtualRow.index}
              ref={virtualizer.measureElement}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                transform: `translateY(${
                  virtualRow.start - virtualizer.options.scrollMargin
                }px)`,
              }}
              className={isLast ? '' : 'border-b border-border'}
            >
              <DocumentRow
                doc={doc}
                documentTypeMap={documentTypeMap}
                correspondentMap={correspondentMap}
                tagMap={tagMap}
                customFields={customFields}
                configuredRefField={configuredRefField}
                returnTo={returnTo}
                selectable={selectable}
                selected={selectedIds?.has(doc.id) ?? false}
                onToggleSelect={onToggleSelect}
                onRowKeyDown={handleRowKeyDown}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

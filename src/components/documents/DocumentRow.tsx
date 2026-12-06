import { Link } from 'react-router-dom';
import type {
  Correspondent,
  CustomField,
  Document,
  DocumentType,
  Tag,
} from '../../api/types';
import { formatRecordDate, resolveReferenceBadge } from '../../utils/records';

interface DocumentRowProps {
  doc: Document;
  documentTypeMap: Map<number, DocumentType>;
  correspondentMap: Map<number, Correspondent>;
  tagMap: Map<number, Tag>;
  customFields: CustomField[];
  configuredRefField: string;
  returnTo: string;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: number) => void;
  onRowKeyDown?: (e: React.KeyboardEvent<HTMLAnchorElement>) => void;
}

export function DocumentRow({
  doc,
  documentTypeMap,
  correspondentMap,
  tagMap,
  customFields,
  configuredRefField,
  returnTo,
  selectable = false,
  selected = false,
  onToggleSelect,
  onRowKeyDown,
}: DocumentRowProps) {
  const docType =
    doc.document_type !== null
      ? documentTypeMap.get(doc.document_type)?.name
      : undefined;
  const correspondent =
    doc.correspondent !== null
      ? correspondentMap.get(doc.correspondent)?.name
      : undefined;

  const badge = resolveReferenceBadge(doc, customFields, configuredRefField);

  const metaSegments = [
    docType ?? 'UNCLASSIFIED',
    formatRecordDate(doc.created_date || doc.created),
    correspondent ?? 'NO CORRESPONDENT',
  ];

  const resolvedTags = doc.tags
    .map((id) => tagMap.get(id))
    .filter((t): t is Tag => Boolean(t));

  return (
    <div
      className={[
        'group flex min-h-[68px] items-center transition-colors hover:bg-surface',
        selected ? 'bg-primary-tint/50' : '',
      ].join(' ')}
    >
      {selectable ? (
        <label className="flex min-h-[68px] min-w-[44px] cursor-pointer items-center justify-center pl-2 sm:pl-3">
          <input
            type="checkbox"
            checked={selected}
            aria-label={`Select ${doc.title || `Record #${doc.id}`}`}
            onChange={() => onToggleSelect?.(doc.id)}
            className="h-4 w-4 rounded-sm border border-input-border accent-primary"
          />
        </label>
      ) : null}

      <Link
        to={`/documents/${doc.id}`}
        state={{ returnTo }}
        onKeyDown={onRowKeyDown}
        data-doc-row="true"
        className="flex min-h-[68px] min-w-0 flex-1 items-center justify-between gap-4 px-4 py-3.5 focus-visible:bg-surface sm:px-5"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h3 className="truncate font-display text-[15px] font-medium text-fg group-hover:text-[var(--brand-accent-text)]">
              {doc.title || doc.original_file_name || `Untitled Record #${doc.id}`}
            </h3>
            {resolvedTags.slice(0, 3).map((tag) => (
              <span
                key={tag.id}
                className="mono-meta inline-flex items-center rounded-sm border border-border bg-surface px-1.5 py-0.5 text-[10px] text-muted"
              >
                {tag.name}
              </span>
            ))}
            {resolvedTags.length > 3 ? (
              <span className="mono-meta text-[10px] text-muted">
                +{resolvedTags.length - 3}
              </span>
            ) : null}
          </div>
          <p className="mono-meta mt-1 truncate text-[11px] text-muted">
            {metaSegments.join(' · ')}
          </p>
        </div>

        <span
          className="mono-meta shrink-0 rounded-sm bg-primary-tint px-2.5 py-1 text-[11px] font-medium text-[var(--brand-accent-text)]"
          title={
            badge.source === 'custom_field'
              ? `${configuredRefField}: ${badge.label}`
              : badge.source === 'asn'
                ? `Archive Serial Number: ${badge.label}`
                : `Record ID: ${badge.label}`
          }
        >
          {badge.label}
        </span>
      </Link>
    </div>
  );
}

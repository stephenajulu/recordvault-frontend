import type { CustomField, Document } from '../api/types';

const MONTHS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;

export function formatRecordDate(isoDate: string | null | undefined): string {
  if (!isoDate) return 'UNDATED';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = MONTHS[parsed.getUTCMonth()] ?? 'JAN';
  const year = parsed.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

export function formatDateTime(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleString('en-KE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatLatency(durationMs: number | undefined): string {
  if (durationMs === undefined || !Number.isFinite(durationMs)) return '';
  if (durationMs < 1000) {
    return `${Math.max(1, Math.round(durationMs))}ms`;
  }
  return `${(durationMs / 1000).toFixed(2)}s`;
}

export interface ReferenceBadge {
  label: string;
  source: 'custom_field' | 'asn' | 'doc_id';
}

export function resolveReferenceBadge(
  doc: Pick<Document, 'id' | 'archive_serial_number' | 'custom_fields'>,
  customFields: CustomField[],
  configuredFieldName: string,
): ReferenceBadge {
  const normalizedTarget = configuredFieldName.trim().toLowerCase();
  if (normalizedTarget.length > 0 && customFields.length > 0) {
    const matchedDef = customFields.find(
      (cf) => cf.name.trim().toLowerCase() === normalizedTarget,
    );
    if (matchedDef) {
      const instance = doc.custom_fields?.find(
        (item) => item.field === matchedDef.id,
      );
      if (
        instance &&
        instance.value !== null &&
        instance.value !== undefined &&
        String(instance.value).trim().length > 0
      ) {
        return {
          label: String(instance.value).trim(),
          source: 'custom_field',
        };
      }
    }
  }

  if (
    doc.archive_serial_number !== null &&
    doc.archive_serial_number !== undefined
  ) {
    return {
      label: `ASN-${String(doc.archive_serial_number).padStart(4, '0')}`,
      source: 'asn',
    };
  }

  return {
    label: `DOC-${String(doc.id).padStart(4, '0')}`,
    source: 'doc_id',
  };
}

export function indexById<T extends { id: number }>(items: T[]): Map<number, T> {
  const map = new Map<number, T>();
  for (const item of items) {
    map.set(item.id, item);
  }
  return map;
}

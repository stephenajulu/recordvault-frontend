import { describe, expect, it } from 'vitest';
import type { CustomField } from '../api/types';
import {
  formatLatency,
  formatRecordDate,
  resolveReferenceBadge,
} from './records';

const customFields: CustomField[] = [
  {
    id: 7,
    name: 'Reference ID',
    data_type: 'string',
    extra_data: null,
    document_count: 12,
  },
];

describe('resolveReferenceBadge', () => {
  it('prefers the configured Reference ID custom field when present', () => {
    const badge = resolveReferenceBadge(
      {
        id: 42,
        archive_serial_number: 14,
        custom_fields: [{ field: 7, value: 'CASE-2019-014' }],
      },
      customFields,
      'Reference ID',
    );
    expect(badge).toEqual({
      label: 'CASE-2019-014',
      source: 'custom_field',
    });
  });

  it('falls back to ASN-{archive_serial_number} when custom field is empty', () => {
    const badge = resolveReferenceBadge(
      {
        id: 42,
        archive_serial_number: 14,
        custom_fields: [{ field: 7, value: '' }],
      },
      customFields,
      'Reference ID',
    );
    expect(badge).toEqual({
      label: 'ASN-0014',
      source: 'asn',
    });
  });

  it('falls back to DOC-{id} when neither custom field nor ASN is set', () => {
    const badge = resolveReferenceBadge(
      {
        id: 5,
        archive_serial_number: null,
        custom_fields: [],
      },
      customFields,
      'Reference ID',
    );
    expect(badge).toEqual({
      label: 'DOC-0005',
      source: 'doc_id',
    });
  });
});

describe('formatting helpers', () => {
  it('formats ISO date as DD MMM YYYY', () => {
    expect(formatRecordDate('2019-11-04')).toBe('04 NOV 2019');
    expect(formatRecordDate(null)).toBe('UNDATED');
  });

  it('formats latency cleanly in ms or seconds', () => {
    expect(formatLatency(42.3)).toBe('42ms');
    expect(formatLatency(1420)).toBe('1.42s');
  });
});

import { describe, expect, it } from 'vitest';
import type { SavedView } from '../api/types';
import {
  archiveFiltersToSavedViewRules,
  savedViewToArchiveFilters,
} from './savedViews';

describe('savedViews rule mapping', () => {
  it('maps a Paperless SavedView into ArchiveFilterState', () => {
    const view: SavedView = {
      id: 3,
      name: '2024 Audit Leases',
      sort_field: 'created',
      sort_reverse: true,
      page_size: 50,
      owner: 1,
      filter_rules: [
        { rule_type: 20, value: 'lease agreement' },
        { rule_type: 3, value: '12' },
        { rule_type: 4, value: '4' },
        { rule_type: 6, value: '8' },
        { rule_type: 22, value: '9,10' },
        { rule_type: 44, value: '2024-01-01' },
        { rule_type: 43, value: '2024-12-31' },
      ],
    };

    expect(savedViewToArchiveFilters(view)).toEqual({
      query: 'lease agreement',
      correspondentId: 12,
      documentTypeId: 4,
      tagIds: [8, 9, 10],
      createdFrom: '2024-01-01',
      createdTo: '2024-12-31',
      ordering: '-created',
    });
  });

  it('serializes ArchiveFilterState into SavedViewFilterRule[]', () => {
    const rules = archiveFiltersToSavedViewRules({
      query: 'tax compliance',
      correspondentId: 2,
      documentTypeId: 5,
      tagIds: [1, 3],
      createdFrom: '2025-01-01',
      createdTo: '2025-06-30',
      ordering: '-created',
    });

    expect(rules).toEqual([
      { rule_type: 20, value: 'tax compliance' },
      { rule_type: 3, value: '2' },
      { rule_type: 4, value: '5' },
      { rule_type: 6, value: '1' },
      { rule_type: 6, value: '3' },
      { rule_type: 44, value: '2025-01-01' },
      { rule_type: 43, value: '2025-06-30' },
    ]);
  });
});

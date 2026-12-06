import type { SavedView, SavedViewFilterRule } from '../api/types';

export interface ArchiveFilterState {
  query: string;
  documentTypeId?: number;
  correspondentId?: number;
  tagIds: number[];
  createdFrom: string;
  createdTo: string;
  ordering: string;
}

export function savedViewToArchiveFilters(view: SavedView): ArchiveFilterState {
  let query = '';
  let documentTypeId: number | undefined;
  let correspondentId: number | undefined;
  const tagIds: number[] = [];
  let createdFrom = '';
  let createdTo = '';

  for (const rule of view.filter_rules ?? []) {
    const val = rule.value?.trim() ?? '';
    if (!val) continue;

    switch (rule.rule_type) {
      case 0:
      case 1:
      case 19:
      case 20:
      case 48:
      case 49:
        query = query ? `${query} ${val}` : val;
        break;
      case 3:
      case 26: {
        const parsed = Number(val.split(',')[0]);
        if (Number.isInteger(parsed) && parsed > 0) correspondentId = parsed;
        break;
      }
      case 4:
      case 28: {
        const parsed = Number(val.split(',')[0]);
        if (Number.isInteger(parsed) && parsed > 0) documentTypeId = parsed;
        break;
      }
      case 6:
      case 22: {
        for (const piece of val.split(',')) {
          const parsed = Number(piece.trim());
          if (Number.isInteger(parsed) && parsed > 0 && !tagIds.includes(parsed)) {
            tagIds.push(parsed);
          }
        }
        break;
      }
      case 9:
      case 44:
        createdFrom = val.slice(0, 10);
        break;
      case 8:
      case 43:
        createdTo = val.slice(0, 10);
        break;
      default:
        break;
    }
  }

  let ordering = query ? 'score' : '-created';
  if (view.sort_field) {
    ordering = view.sort_reverse ? `-${view.sort_field}` : view.sort_field;
  }

  return {
    query,
    documentTypeId,
    correspondentId,
    tagIds,
    createdFrom,
    createdTo,
    ordering,
  };
}

export function archiveFiltersToSavedViewRules(
  filters: ArchiveFilterState,
): SavedViewFilterRule[] {
  const rules: SavedViewFilterRule[] = [];

  if (filters.query.trim().length > 0) {
    rules.push({ rule_type: 20, value: filters.query.trim() });
  }
  if (filters.correspondentId !== undefined) {
    rules.push({ rule_type: 3, value: String(filters.correspondentId) });
  }
  if (filters.documentTypeId !== undefined) {
    rules.push({ rule_type: 4, value: String(filters.documentTypeId) });
  }
  for (const tagId of filters.tagIds) {
    rules.push({ rule_type: 6, value: String(tagId) });
  }
  if (filters.createdFrom) {
    rules.push({ rule_type: 44, value: filters.createdFrom });
  }
  if (filters.createdTo) {
    rules.push({ rule_type: 43, value: filters.createdTo });
  }

  return rules;
}

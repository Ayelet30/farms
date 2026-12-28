import type { ChildRow } from '../../Types/detailes.model';
import { dbTenant } from '../../services/legacy-compat';

export type DirectoryRow = ChildRow & { has_parent?: boolean; parent_uid?: string; email?: string };
export type DirectoryPage = {
  rows: DirectoryRow[];
  count: number;
  unavailable: boolean;
  stats: { total: number; pending: number; activeChildren: number; withoutParent: number; recipients: number };
};
export type DirectoryNavigation = { previous?: string; next?: string; index: number; total: number };
export type DirectoryOptions = {
  instructors: { id_number: string; first_name: string; last_name: string }[];
  types: string[];
};
export type DirectoryQuery = {
  filters: Record<string, unknown>;
  today: string;
  fields: string[];
};

export function directoryFilters(input: Record<string, unknown>): Record<string, unknown> {
  const filters: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value == null || value === '' || (value === 'all' && !['search','parentSearch'].includes(key))) continue;
    if (['termsFrom','termsTo','entryFrom','entryTo'].includes(key)) {
      // Preserve the directory's existing UTC start and local end of day.
      const date = new Date(String(value));
      if (key.endsWith('To')) date.setHours(23,59,59,999);
      filters[key] = date.toISOString();
    } else {
      filters[key] = value;
    }
  }
  return filters;
}

export async function directoryRead<T>(request: Record<string, unknown>, signal: AbortSignal): Promise<T> {
  signal.throwIfAborted();
  const { data, error } = await dbTenant().rpc('secretary_children_page', { p_request: request }).abortSignal(signal);
  signal.throwIfAborted();
  if (error) throw error;
  return data as T;
}

// Bulk actions materialise only the requested projection, never the open page's rows.
// Reject a changing result set instead of exporting or addressing a partial selection.
export async function collectDirectory(
  action: 'export' | 'email', query: DirectoryQuery, count: number, signal: AbortSignal,
  read = directoryRead
): Promise<DirectoryRow[]> {
  const rows: DirectoryRow[] = [];
  const seen = new Set<string>();
  for (let page = 1; rows.length < count; page++) {
    const result = await read<DirectoryPage>({ ...query, action, page, size: 100 }, signal);
    signal.throwIfAborted();
    if (result.count !== count || result.rows.length !== Math.min(100, count - rows.length)) {
      throw new Error('Directory changed');
    }
    for (const row of result.rows) {
      if (!row.child_uuid || seen.has(row.child_uuid)) throw new Error('Directory changed');
      seen.add(row.child_uuid);
      rows.push(row);
    }
  }
  return rows;
}

export function recipientEmails(rows: DirectoryRow[]): string[] {
  const parents = new Map<string, string>();
  for (const row of rows) {
    const email = row.email?.trim().toLowerCase();
    if (row.parent_uid && email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) parents.set(row.parent_uid,email);
  }
  return [...parents.values()];
}

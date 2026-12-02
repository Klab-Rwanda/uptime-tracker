import { superAdminApi, type AdminOrganization, type AdminUser, type Page } from '../../../services/superAdminApi';

const PAGE_SIZE = 200; // the most the API returns at once
const MAX_RECORDS = 2000;

export interface FullList<T> {
  items: T[];
  total: number;
  /** False when there were more than MAX_RECORDS, so charts can say so. */
  complete: boolean;
}

const loadAll = async <T extends { id: string }>(
  fetchPage: (params: { limit: number; offset: number }) => Promise<Page<T>>,
): Promise<FullList<T>> => {
  const first = await fetchPage({ limit: PAGE_SIZE, offset: 0 });
  const total = first.meta.total;
  const offsets: number[] = [];
  for (let offset = PAGE_SIZE; offset < Math.min(total, MAX_RECORDS); offset += PAGE_SIZE) offsets.push(offset);
  const rest = await Promise.all(offsets.map((offset) => fetchPage({ limit: PAGE_SIZE, offset })));
  // A record created while loading can shift onto two pages; count it once.
  const byId = new Map([first, ...rest].flatMap((page) => page.data).map((item) => [item.id, item]));
  return { items: [...byId.values()], total, complete: total <= MAX_RECORDS };
};

/**
 * Every organization and user, for the overview charts. The API has no
 * history endpoint yet, so growth is counted from each record's created_at.
 */
export const loadEverything = async (): Promise<{ organizations: FullList<AdminOrganization>; users: FullList<AdminUser> }> => {
  const [organizations, users] = await Promise.all([loadAll(superAdminApi.organizations), loadAll(superAdminApi.users)]);
  return { organizations, users };
};

// Walk a paginated public list endpoint 50 items at a time until every item has been read
import type { Page } from '@/lib/api/types';

export const COLLECT_PAGE_LIMIT = 50;
const MAX_PAGES = 1000;

type PageFetcher<T> = (paging: { page: number; limit: number }) => Promise<Page<T>>;

export async function collectAll<T>(fetchPage: PageFetcher<T>): Promise<T[]> {
    const items: T[] = [];
    for (let page = 1; page <= MAX_PAGES; page += 1) {
        const result = await fetchPage({ page, limit: COLLECT_PAGE_LIMIT });
        items.push(...result.items);
        if (result.items.length === 0 || page * COLLECT_PAGE_LIMIT >= result.total) {
            break;
        }
    }
    return items;
}

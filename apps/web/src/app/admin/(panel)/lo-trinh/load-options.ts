// Loads every restaurant and dish (50 per request, bounded) as select options for the itinerary stops editor
import 'server-only';
import { getAdminDishes, getAdminRestaurants } from '@/lib/api/admin';
import type { Page } from '@/lib/api/admin-types';
import type { ItineraryOption } from './itinerary-model';

const PAGE_LIMIT = 50;
const MAX_PAGES = 20;

async function loadAll<T>(fetchPage: (page: number) => Promise<Page<T> | null>): Promise<T[] | null> {
    const items: T[] = [];
    for (let page = 1; page <= MAX_PAGES; page += 1) {
        const result = await fetchPage(page);
        if (!result) {
            return null;
        }
        items.push(...result.items);
        if (result.items.length < PAGE_LIMIT || items.length >= result.total) {
            break;
        }
    }
    return items;
}

const byLabel = (a: ItineraryOption, b: ItineraryOption) => a.label.localeCompare(b.label, 'vi');

export type StopOptions = { restaurants: ItineraryOption[]; dishes: ItineraryOption[] };

export async function loadStopOptions(): Promise<StopOptions | null> {
    const [restaurants, dishes] = await Promise.all([
        loadAll((page) => getAdminRestaurants({ page, limit: PAGE_LIMIT })),
        loadAll((page) => getAdminDishes({ page, limit: PAGE_LIMIT })),
    ]);
    if (!restaurants || !dishes) {
        return null;
    }
    return {
        restaurants: restaurants
            .map((item) => ({
                value: String(item.id),
                label: item.published ? item.name : `${item.name} (đang ẩn)`,
            }))
            .sort(byLabel),
        dishes: dishes.map((item) => ({ value: String(item.id), label: item.name })),
    };
}

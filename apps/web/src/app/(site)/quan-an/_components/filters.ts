// Restaurant list filters: parse the query string safely, price choices and links that keep or drop filters
import { formatPrice } from '@/lib/format';
import { getPage, getPositiveInt, getSlug, getText, type SearchParams } from '@/lib/search-params';

export type RestaurantListFilters = { q?: string; district?: string; dish?: string; maxPrice?: number };

export const PRICE_OPTIONS = [50_000, 100_000, 200_000].map((value) => ({
    value,
    label: `Đến ${formatPrice(value)}`,
}));

export const LIST_PATH = '/quan-an';

export function parseFilters(params: SearchParams): { filters: RestaurantListFilters; page: number } {
    const maxPrice = getPositiveInt(params, 'maxPrice');
    return {
        filters: {
            q: getText(params, 'q', 100),
            district: getSlug(params, 'district'),
            dish: getSlug(params, 'dish'),
            maxPrice: PRICE_OPTIONS.some((option) => option.value === maxPrice) ? maxPrice : undefined,
        },
        page: getPage(params),
    };
}

export function hasFilters(filters: RestaurantListFilters): boolean {
    return Object.values(filters).some((value) => value !== undefined);
}

export function toQuery(filters: RestaurantListFilters): Record<string, string | undefined> {
    return {
        q: filters.q,
        district: filters.district,
        dish: filters.dish,
        maxPrice: filters.maxPrice === undefined ? undefined : String(filters.maxPrice),
    };
}

export function listHref(filters: RestaurantListFilters): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(toQuery(filters))) {
        if (value) {
            params.set(key, value);
        }
    }
    const search = params.toString();
    return search ? `${LIST_PATH}?${search}` : LIST_PATH;
}

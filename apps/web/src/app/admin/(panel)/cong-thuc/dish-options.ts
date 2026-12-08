// Server loader for the recipe dish picker: every dish (50 per request, capped) plus the recipe's current dish
import 'server-only';
import { getAdminDishes } from '@/lib/api/admin';
import type { DishOption } from './recipe-values';

const PAGE_SIZE = 50;
const MAX_PAGES = 20;

export async function getDishOptions(): Promise<DishOption[] | null> {
    const options: DishOption[] = [];
    for (let page = 1; page <= MAX_PAGES; page += 1) {
        const result = await getAdminDishes({ page, limit: PAGE_SIZE });
        if (!result) {
            return null;
        }
        options.push(...result.items.map((dish) => ({ id: dish.id, name: dish.name })));
        if (result.items.length < PAGE_SIZE || options.length >= result.total) {
            break;
        }
    }
    return options;
}

export function withCurrentDish(options: DishOption[], dish: DishOption): DishOption[] {
    return options.some((option) => option.id === dish.id) ? options : [dish, ...options];
}

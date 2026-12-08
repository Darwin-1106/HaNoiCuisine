// Uncached server read of the public dish (its tags and recipes are not in the admin API); null when unavailable
import 'server-only';
import { SLUG_PATTERN } from '@/components/admin/form-utils';
import type { DishDetail } from '@/lib/api/types';
import { requireOriginEnv } from '@/lib/env';

export async function getFreshPublicDish(slug: string): Promise<DishDetail | null> {
    if (!SLUG_PATTERN.test(slug)) {
        return null;
    }
    try {
        const res = await fetch(`${requireOriginEnv('API_BASE_URL')}/api/v1/dishes/${encodeURIComponent(slug)}`, {
            cache: 'no-store',
        });
        if (!res.ok) {
            return null;
        }
        const dish = (await res.json()) as Partial<DishDetail> | null;
        if (!dish || !Array.isArray(dish.tags) || !Array.isArray(dish.recipes)) {
            return null;
        }
        return dish as DishDetail;
    } catch {
        return null;
    }
}

// Load one published restaurant by slug, returning null for malformed slugs without calling the API
import { getRestaurant } from '@/lib/api/public';
import { getSlug } from '@/lib/search-params';

export async function loadRestaurant(slug: string) {
    const safeSlug = getSlug({ slug }, 'slug');
    return safeSlug ? getRestaurant(safeSlug) : null;
}

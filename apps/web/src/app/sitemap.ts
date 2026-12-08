// sitemap.xml built per request: section pages plus every public restaurant, dish, recipe, article and itinerary
import type { MetadataRoute } from 'next';
import { collectAll } from '@/components/seo/collect-all';
import { listArticles, listDishes, listItineraries, listRecipes, listRestaurants } from '@/lib/api/public';
import { siteUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

const SECTION_PATHS = [
    '/',
    '/quan-an',
    '/mon-an',
    '/mon-theo-mua',
    '/cong-thuc',
    '/cam-nang',
    '/lo-trinh',
    '/tim-kiem',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const base = siteUrl();
    const [restaurants, dishes, recipes, articles, itineraries] = await Promise.all([
        collectAll(listRestaurants),
        collectAll(listDishes),
        collectAll(listRecipes),
        collectAll(listArticles),
        collectAll(listItineraries),
    ]);
    const detail = (section: string, slug: string) => `${base}/${section}/${encodeURIComponent(slug)}`;
    return [
        ...SECTION_PATHS.map((path) => ({ url: `${base}${path}` })),
        ...restaurants.map((item) => ({ url: detail('quan-an', item.slug) })),
        ...dishes.map((item) => ({ url: detail('mon-an', item.slug) })),
        ...recipes.map((item) => ({ url: detail('cong-thuc', item.slug) })),
        ...articles.map((item) => ({ url: detail('cam-nang', item.slug), lastModified: item.publishedAt })),
        ...itineraries.map((item) => ({ url: detail('lo-trinh', item.slug) })),
    ];
}

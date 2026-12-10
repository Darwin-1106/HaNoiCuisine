// sitemap.xml built per request: every section and public detail page in each locale, with hreflang alternates
import type { MetadataRoute } from 'next';
import { collectAll } from '@/components/seo/collect-all';
import { localeAlternates } from '@/components/seo/page-metadata';
import { localizedPath } from '@/i18n/paths';
import { routing } from '@/i18n/routing';
import { listArticles, listDishes, listItineraries, listRecipes, listRestaurants } from '@/lib/api/public';
import { absoluteUrl } from '@/lib/site-url';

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

type Page = { path: string; lastModified?: string };

function localizedEntries({ path, lastModified }: Page): MetadataRoute.Sitemap {
    const languages = localeAlternates(path);
    return routing.locales.map((locale) => ({
        url: absoluteUrl(localizedPath(path, locale)),
        ...(lastModified ? { lastModified } : {}),
        alternates: { languages },
    }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [restaurants, dishes, recipes, articles, itineraries] = await Promise.all([
        collectAll(listRestaurants),
        collectAll(listDishes),
        collectAll(listRecipes),
        collectAll(listArticles),
        collectAll(listItineraries),
    ]);
    const detail = (section: string, slug: string) => `/${section}/${encodeURIComponent(slug)}`;
    const pages: Page[] = [
        ...SECTION_PATHS.map((path) => ({ path })),
        ...restaurants.map((item) => ({ path: detail('quan-an', item.slug) })),
        ...dishes.map((item) => ({ path: detail('mon-an', item.slug) })),
        ...recipes.map((item) => ({ path: detail('cong-thuc', item.slug) })),
        ...articles.map((item) => ({ path: detail('cam-nang', item.slug), lastModified: item.publishedAt })),
        ...itineraries.map((item) => ({ path: detail('lo-trinh', item.slug) })),
    ];
    return pages.flatMap(localizedEntries);
}

// sitemap tests: section and detail URLs in both locales with hreflang alternates, paging, article dates, encoding
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listArticles, listDishes, listItineraries, listRecipes, listRestaurants } from '@/lib/api/public';
import type { ArticleSummary, Page } from '@/lib/api/types';
import { autumnArticle, bunCha, phoBo, phoRecipe, phoThin } from '@/test/fixtures';
import sitemap, { dynamic } from '../sitemap';

vi.mock('@/lib/api/public', () => ({
    listRestaurants: vi.fn(),
    listDishes: vi.fn(),
    listRecipes: vi.fn(),
    listArticles: vi.fn(),
    listItineraries: vi.fn(),
}));

const BASE = 'https://hanoicuisine.test';

function pageOf<T>(items: T[], total: number, page = 1): Page<T> {
    return { items, total, page, limit: 50 };
}

const article: ArticleSummary = {
    title: autumnArticle.title,
    slug: autumnArticle.slug,
    summary: autumnArticle.summary,
    coverImage: null,
    publishedAt: autumnArticle.publishedAt,
    author: autumnArticle.author,
};

const manyRestaurants = Array.from({ length: 51 }, (_, index) => ({
    ...phoThin,
    id: index + 1,
    slug: `quan-${index + 1}`,
}));

beforeEach(() => {
    vi.stubEnv('SITE_URL', BASE);
    vi.mocked(listRestaurants)
        .mockResolvedValueOnce(pageOf(manyRestaurants.slice(0, 50), 51))
        .mockResolvedValueOnce(pageOf(manyRestaurants.slice(50), 51, 2));
    vi.mocked(listDishes).mockResolvedValue(pageOf([phoBo, { ...bunCha, slug: 'bún-chả' }], 2));
    vi.mocked(listRecipes).mockResolvedValue(pageOf([phoRecipe], 1));
    vi.mocked(listArticles).mockResolvedValue(pageOf([article], 1));
    vi.mocked(listItineraries).mockResolvedValue(pageOf([], 0));
});

function alternates(path: string) {
    const english = path === '/' ? '/en' : `/en${path}`;
    return { languages: { vi: `${BASE}${path}`, en: `${BASE}${english}`, 'x-default': `${BASE}${path}` } };
}

describe('sitemap', () => {
    it('renders per request', () => {
        expect(dynamic).toBe('force-dynamic');
    });

    it('lists the section pages first in Vietnamese and English with hreflang alternates', async () => {
        const entries = await sitemap();

        expect(entries.slice(0, 16).map((entry) => entry.url)).toEqual([
            `${BASE}/`,
            `${BASE}/en`,
            `${BASE}/quan-an`,
            `${BASE}/en/quan-an`,
            `${BASE}/mon-an`,
            `${BASE}/en/mon-an`,
            `${BASE}/mon-theo-mua`,
            `${BASE}/en/mon-theo-mua`,
            `${BASE}/cong-thuc`,
            `${BASE}/en/cong-thuc`,
            `${BASE}/cam-nang`,
            `${BASE}/en/cam-nang`,
            `${BASE}/lo-trinh`,
            `${BASE}/en/lo-trinh`,
            `${BASE}/tim-kiem`,
            `${BASE}/en/tim-kiem`,
        ]);
        expect(entries[0]).toEqual({ url: `${BASE}/`, alternates: alternates('/') });
        expect(entries[3]).toEqual({ url: `${BASE}/en/quan-an`, alternates: alternates('/quan-an') });
    });

    it('reads every list 50 items at a time until the total is reached', async () => {
        const entries = await sitemap();

        expect(listRestaurants).toHaveBeenNthCalledWith(1, { page: 1, limit: 50 });
        expect(listRestaurants).toHaveBeenNthCalledWith(2, { page: 2, limit: 50 });
        expect(listRestaurants).toHaveBeenCalledTimes(2);
        for (const list of [listDishes, listRecipes, listArticles, listItineraries]) {
            expect(list).toHaveBeenCalledTimes(1);
            expect(list).toHaveBeenCalledWith({ page: 1, limit: 50 });
        }
        const restaurantUrls = entries.filter((entry) => entry.url.startsWith(`${BASE}/quan-an/`));
        expect(restaurantUrls).toHaveLength(51);
        expect(entries.filter((entry) => entry.url.startsWith(`${BASE}/en/quan-an/`))).toHaveLength(51);
        expect(restaurantUrls.at(-1)).toEqual({
            url: `${BASE}/quan-an/quan-51`,
            alternates: alternates('/quan-an/quan-51'),
        });
    });

    it('builds encoded detail URLs in both locales and dates only articles', async () => {
        const entries = await sitemap();

        expect(entries).toContainEqual({ url: `${BASE}/mon-an/pho-bo`, alternates: alternates('/mon-an/pho-bo') });
        expect(entries).toContainEqual({ url: `${BASE}/en/mon-an/pho-bo`, alternates: alternates('/mon-an/pho-bo') });
        expect(entries).toContainEqual({
            url: `${BASE}/mon-an/b%C3%BAn-ch%E1%BA%A3`,
            alternates: alternates('/mon-an/b%C3%BAn-ch%E1%BA%A3'),
        });
        expect(entries).toContainEqual({
            url: `${BASE}/cong-thuc/cach-nau-pho-bo`,
            alternates: alternates('/cong-thuc/cach-nau-pho-bo'),
        });
        for (const url of [`${BASE}/cam-nang/mua-thu-ha-noi-an-gi`, `${BASE}/en/cam-nang/mua-thu-ha-noi-an-gi`]) {
            expect(entries).toContainEqual({
                url,
                lastModified: '2026-10-20T00:00:00.000Z',
                alternates: alternates('/cam-nang/mua-thu-ha-noi-an-gi'),
            });
        }
        expect(entries.filter((entry) => 'lastModified' in entry)).toHaveLength(2);
        expect(entries.some((entry) => entry.url.includes('/lo-trinh/'))).toBe(false);
        expect(entries).toHaveLength(2 * (8 + 51 + 2 + 1 + 1));
    });

    it('fails instead of serving a partial sitemap when the API fails', async () => {
        vi.mocked(listRecipes).mockReset();
        vi.mocked(listRecipes).mockRejectedValue(new Error('API down'));
        await expect(sitemap()).rejects.toThrow('API down');
    });
});

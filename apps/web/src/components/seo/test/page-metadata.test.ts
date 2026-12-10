// pageMetadata tests: canonical in the page locale, hreflang alternates, localized Open Graph, https-only images, noindex
import { describe, expect, it, vi } from 'vitest';
import { localeAlternates, NOINDEX, pageMetadata } from '../page-metadata';

const BASE = 'https://hanoicuisine.test';

describe('pageMetadata', () => {
    it('builds title, description, canonical, alternates and Open Graph from SITE_URL', () => {
        vi.stubEnv('SITE_URL', BASE);

        expect(
            pageMetadata({ title: 'Quán ăn', description: 'Quán ngon Hà Nội.', path: '/quan-an', locale: 'vi' }),
        ).toEqual({
            title: 'Quán ăn',
            description: 'Quán ngon Hà Nội.',
            alternates: {
                canonical: `${BASE}/quan-an`,
                languages: {
                    vi: `${BASE}/quan-an`,
                    en: `${BASE}/en/quan-an`,
                    'x-default': `${BASE}/quan-an`,
                },
            },
            openGraph: {
                title: 'Quán ăn',
                description: 'Quán ngon Hà Nội.',
                url: `${BASE}/quan-an`,
                siteName: 'HaNoiCuisine',
                locale: 'vi_VN',
                alternateLocale: ['en_GB'],
                type: 'website',
            },
        });
    });

    it('points the canonical and Open Graph of English pages at the /en URL', () => {
        vi.stubEnv('SITE_URL', BASE);

        const metadata = pageMetadata({ title: 'Restaurants', description: 'Eat.', path: '/quan-an', locale: 'en' });

        expect(metadata.alternates?.canonical).toBe(`${BASE}/en/quan-an`);
        expect(metadata.alternates?.languages).toEqual(localeAlternates('/quan-an'));
        expect(metadata.openGraph).toMatchObject({
            url: `${BASE}/en/quan-an`,
            locale: 'en_GB',
            alternateLocale: ['vi_VN'],
        });
    });

    it('maps the home page to / and /en', () => {
        vi.stubEnv('SITE_URL', BASE);

        expect(localeAlternates('/')).toEqual({ vi: `${BASE}/`, en: `${BASE}/en`, 'x-default': `${BASE}/` });
        expect(pageMetadata({ title: 'A', description: 'B', path: '/', locale: 'en' }).alternates?.canonical).toBe(
            `${BASE}/en`,
        );
    });

    it('marks articles with their publish time and adds only https images', () => {
        vi.stubEnv('SITE_URL', BASE);

        const article = pageMetadata({
            title: 'Mùa thu',
            description: 'Cốm.',
            path: '/cam-nang/mua-thu',
            locale: 'vi',
            type: 'article',
            publishedTime: '2026-10-20T00:00:00.000Z',
            image: 'https://cdn.example.test/thu.jpg',
        });
        expect(article.openGraph).toMatchObject({
            type: 'article',
            publishedTime: '2026-10-20T00:00:00.000Z',
            images: [{ url: 'https://cdn.example.test/thu.jpg' }],
        });

        const insecure = pageMetadata({
            title: 'A',
            description: 'B',
            path: '/',
            locale: 'vi',
            image: 'http://x.test/a.jpg',
        });
        expect(insecure.openGraph).not.toHaveProperty('images');
        expect(insecure.robots).toBeUndefined();
    });

    it('adds noindex, follow when asked', () => {
        vi.stubEnv('SITE_URL', BASE);
        expect(
            pageMetadata({ title: 'A', description: 'B', path: '/tim-kiem', locale: 'vi', noindex: true }).robots,
        ).toEqual(NOINDEX);
        expect(NOINDEX).toEqual({ index: false, follow: true });
    });

    it('fails fast without SITE_URL', () => {
        vi.stubEnv('SITE_URL', '');
        expect(() => pageMetadata({ title: 'A', description: 'B', path: '/', locale: 'vi' })).toThrow(/SITE_URL/);
    });
});

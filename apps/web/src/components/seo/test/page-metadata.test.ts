// pageMetadata tests: absolute canonical, Vietnamese Open Graph, https-only images and noindex
import { describe, expect, it, vi } from 'vitest';
import { NOINDEX, pageMetadata } from '../page-metadata';

describe('pageMetadata', () => {
    it('builds title, description, canonical and Open Graph from SITE_URL', () => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');

        expect(pageMetadata({ title: 'Quán ăn', description: 'Quán ngon Hà Nội.', path: '/quan-an' })).toEqual({
            title: 'Quán ăn',
            description: 'Quán ngon Hà Nội.',
            alternates: { canonical: 'https://hanoicuisine.test/quan-an' },
            openGraph: {
                title: 'Quán ăn',
                description: 'Quán ngon Hà Nội.',
                url: 'https://hanoicuisine.test/quan-an',
                siteName: 'HaNoiCuisine',
                locale: 'vi_VN',
                type: 'website',
            },
        });
    });

    it('marks articles with their publish time and adds only https images', () => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');

        const article = pageMetadata({
            title: 'Mùa thu',
            description: 'Cốm.',
            path: '/cam-nang/mua-thu',
            type: 'article',
            publishedTime: '2026-10-20T00:00:00.000Z',
            image: 'https://cdn.example.test/thu.jpg',
        });
        expect(article.openGraph).toMatchObject({
            type: 'article',
            publishedTime: '2026-10-20T00:00:00.000Z',
            images: [{ url: 'https://cdn.example.test/thu.jpg' }],
        });

        const insecure = pageMetadata({ title: 'A', description: 'B', path: '/', image: 'http://x.test/a.jpg' });
        expect(insecure.openGraph).not.toHaveProperty('images');
        expect(insecure.robots).toBeUndefined();
    });

    it('adds noindex, follow when asked', () => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
        expect(pageMetadata({ title: 'A', description: 'B', path: '/tim-kiem', noindex: true }).robots).toEqual(
            NOINDEX,
        );
        expect(NOINDEX).toEqual({ index: false, follow: true });
    });

    it('fails fast without SITE_URL', () => {
        vi.stubEnv('SITE_URL', '');
        expect(() => pageMetadata({ title: 'A', description: 'B', path: '/' })).toThrow(/SITE_URL/);
    });
});

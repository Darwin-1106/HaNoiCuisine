// Section page metadata tests: every public section has its own title, canonical URL and Open Graph per locale
import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { generateMetadata as articlesMetadata } from '@/app/[locale]/(site)/cam-nang/page';
import { generateMetadata as recipesMetadata } from '@/app/[locale]/(site)/cong-thuc/page';
import { generateMetadata as itinerariesMetadata } from '@/app/[locale]/(site)/lo-trinh/page';
import { generateMetadata as dishesMetadata } from '@/app/[locale]/(site)/mon-an/page';
import { generateMetadata as seasonsMetadata } from '@/app/[locale]/(site)/mon-theo-mua/page';
import { generateMetadata as homeMetadata } from '@/app/[locale]/(site)/page';
import { generateMetadata as restaurantsMetadata } from '@/app/[locale]/(site)/quan-an/page';
import { generateMetadata as searchMetadata } from '@/app/[locale]/(site)/tim-kiem/page';

vi.mock('@/lib/api/public', () => ({}));

const ORIGIN = 'https://hanoicuisine.test';

async function sectionMetadata(locale: Locale): Promise<Array<[string, Metadata]>> {
    const params = () => ({ params: Promise.resolve({ locale }) });
    const withSearch = () => ({ ...params(), searchParams: Promise.resolve({}) });
    return [
        ['/', await homeMetadata(params())],
        ['/quan-an', await restaurantsMetadata(params())],
        ['/mon-an', await dishesMetadata(params())],
        ['/mon-theo-mua', await seasonsMetadata(params())],
        ['/cong-thuc', await recipesMetadata(params())],
        ['/lo-trinh', await itinerariesMetadata(params())],
        ['/cam-nang', await articlesMetadata(withSearch())],
        ['/tim-kiem', await searchMetadata(withSearch())],
    ];
}

function expectSectionMetadata(sections: Array<[string, Metadata]>, locale: Locale) {
    for (const [path, metadata] of sections) {
        const viUrl = `${ORIGIN}${path}`;
        const enUrl = path === '/' ? `${ORIGIN}/en` : `${ORIGIN}/en${path}`;
        const url = locale === 'en' ? enUrl : viUrl;
        expect(metadata.alternates?.canonical).toBe(url);
        expect(metadata.alternates?.languages).toEqual({ vi: viUrl, en: enUrl, 'x-default': viUrl });
        expect(metadata.description).toBeTruthy();
        expect(metadata.openGraph).toMatchObject({
            title: metadata.title,
            description: metadata.description,
            url,
            locale: locale === 'en' ? 'en_GB' : 'vi_VN',
            alternateLocale: [locale === 'en' ? 'vi_VN' : 'en_GB'],
            type: 'website',
        });
        expect(metadata.robots).toBeUndefined();
    }
    const titles = sections.map(([, metadata]) => metadata.title);
    expect(new Set(titles).size).toBe(titles.length);
}

describe('section page metadata', () => {
    it('gives each section a unique title, description and absolute canonical URL', async () => {
        vi.stubEnv('SITE_URL', ORIGIN);

        const sections = await sectionMetadata('vi');

        expectSectionMetadata(sections, 'vi');
        const titles = sections.map(([, metadata]) => metadata.title);
        expect(titles).toContain('Quán ăn');
        expect(titles).toContain('Ẩm thực Hà Nội theo mùa');
    });

    it('gives each section a unique English title, description and /en canonical', async () => {
        vi.stubEnv('SITE_URL', ORIGIN);

        const sections = await sectionMetadata('en');

        expectSectionMetadata(sections, 'en');
        const byPath = Object.fromEntries(sections);
        expect(byPath['/quan-an'].title).toBe('Restaurants');
        expect(byPath['/quan-an'].description).toBe(
            'Great places to eat in Hanoi: search by name, filter by district, dish and price.',
        );
        expect(byPath['/'].title).toBe('Hanoi food by season');
        expect(byPath['/mon-an'].title).toBe('Dishes');
        expect(byPath['/mon-theo-mua'].title).toBe('Seasonal dishes');
        expect(byPath['/cong-thuc'].title).toBe('Recipes');
        expect(byPath['/lo-trinh'].title).toBe('Food itineraries');
        expect(byPath['/cam-nang'].title).toBe('Guides');
        expect(byPath['/tim-kiem'].title).toBe('Search');
    });
});

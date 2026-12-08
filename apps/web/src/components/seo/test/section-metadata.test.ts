// Section page metadata tests: every public section has its own Vietnamese title, canonical URL and Open Graph
import { describe, expect, it, vi } from 'vitest';
import { generateMetadata as articlesMetadata } from '@/app/(site)/cam-nang/page';
import { generateMetadata as recipesMetadata } from '@/app/(site)/cong-thuc/page';
import { generateMetadata as itinerariesMetadata } from '@/app/(site)/lo-trinh/page';
import { generateMetadata as dishesMetadata } from '@/app/(site)/mon-an/page';
import { generateMetadata as seasonsMetadata } from '@/app/(site)/mon-theo-mua/page';
import { generateMetadata as homeMetadata } from '@/app/(site)/page';
import { generateMetadata as restaurantsMetadata } from '@/app/(site)/quan-an/page';
import { generateMetadata as searchMetadata } from '@/app/(site)/tim-kiem/page';

vi.mock('@/lib/api/public', () => ({}));

const noParams = { searchParams: Promise.resolve({}) };

describe('section page metadata', () => {
    it('gives each section a unique title, description and absolute canonical URL', async () => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
        const sections = [
            ['/', homeMetadata()],
            ['/quan-an', restaurantsMetadata()],
            ['/mon-an', dishesMetadata()],
            ['/mon-theo-mua', seasonsMetadata()],
            ['/cong-thuc', recipesMetadata()],
            ['/lo-trinh', itinerariesMetadata()],
            ['/cam-nang', await articlesMetadata(noParams)],
            ['/tim-kiem', await searchMetadata(noParams)],
        ] as const;

        for (const [path, metadata] of sections) {
            const url = `https://hanoicuisine.test${path}`;
            expect(metadata.alternates?.canonical).toBe(url);
            expect(metadata.description).toBeTruthy();
            expect(metadata.openGraph).toMatchObject({
                title: metadata.title,
                description: metadata.description,
                url,
                locale: 'vi_VN',
                type: 'website',
            });
            expect(metadata.robots).toBeUndefined();
        }
        const titles = sections.map(([, metadata]) => metadata.title);
        expect(new Set(titles).size).toBe(titles.length);
        expect(titles).toContain('Quán ăn');
        expect(titles).toContain('Ẩm thực Hà Nội theo mùa');
    });
});

// Home page tests: metadata, dish request, season pick, selected dish block, picker, fan links, empty and error states, English UI
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listDishes } from '@/lib/api/public';
import type { DishSummary } from '@/lib/api/types';
import { bunCha, page, phoBo } from '@/test/fixtures';
import { renderWithIntl } from '@/test/intl';
import HomePage, { generateMetadata } from '../page';

vi.mock('@/lib/api/public', () => ({ listDishes: vi.fn() }));

const banhCuon: DishSummary = {
    ...phoBo,
    id: 4,
    name: 'Bánh cuốn',
    slug: 'banh-cuon',
    seasons: [{ bestMonths: '2-4', season: { name: 'Xuân', slug: 'xuan' } }],
};

async function renderHome(locale: 'vi' | 'en' = 'vi') {
    renderWithIntl(await HomePage({ params: Promise.resolve({ locale }) }), { locale });
}

describe('HomePage', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-12-07T03:00:00.000Z'));
        vi.mocked(listDishes).mockResolvedValue(page([banhCuon, bunCha, phoBo]));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('asks the API for the first twelve dishes only', async () => {
        await renderHome();

        expect(listDishes).toHaveBeenCalledTimes(1);
        expect(listDishes).toHaveBeenCalledWith({ limit: 12 });
    });

    it('has exactly one level-one heading', async () => {
        await renderHome();

        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    });

    it('starts on the first dish of the current Hà Nội season with its season eyebrow', async () => {
        await renderHome();

        expect(screen.getByRole('heading', { level: 2, name: 'Phở bò' })).toBeInTheDocument();
        expect(screen.getByText('Món theo mùa · Mùa đông')).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Phở bò' })).toHaveAttribute('aria-checked', 'true');
    });

    it('falls back to the first dish when none is in season', async () => {
        vi.setSystemTime(new Date('2026-06-15T03:00:00.000Z'));
        vi.mocked(listDishes).mockResolvedValue(page([banhCuon, phoBo]));

        await renderHome();

        expect(screen.getByRole('heading', { level: 2, name: 'Bánh cuốn' })).toBeInTheDocument();
    });

    it('lists every dish in an accessible picker and on the table', async () => {
        await renderHome();

        const picker = screen.getByRole('radiogroup', { name: 'Hôm nay, bạn muốn ăn gì?' });
        expect(within(picker).getAllByRole('radio')).toHaveLength(3);
        for (const name of ['Bánh cuốn', 'Bún chả', 'Phở bò']) {
            expect(within(picker).getByRole('radio', { name })).toBeInTheDocument();
        }
        expect(screen.getAllByTestId('home-plate')).toHaveLength(3);
    });

    it('links the five fan panels to their sections', async () => {
        await renderHome();

        const fan = screen.getAllByRole('navigation', { name: 'Khám phá Hà Nội' })[0];
        const expected: Array<[string, string]> = [
            ['Quán ăn', '/quan-an'],
            ['Món theo mùa', '/mon-theo-mua'],
            ['Công thức', '/cong-thuc'],
            ['Cẩm nang', '/cam-nang'],
            ['Lộ trình 1 ngày', '/lo-trinh'],
        ];
        for (const [name, href] of expected) {
            const links = within(fan).getAllByRole('link', { name });
            expect(links).toHaveLength(2);
            links.forEach((link) => expect(link).toHaveAttribute('href', href));
        }
    });

    it('shows an empty state but keeps the fan when there are no dishes', async () => {
        vi.mocked(listDishes).mockResolvedValue(page([]));

        await renderHome();

        expect(screen.getByText('Chưa có món ăn nào')).toBeInTheDocument();
        expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
        expect(screen.getAllByRole('link', { name: 'Quán ăn' })).toHaveLength(2);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    });

    it('shows an error state but keeps the fan when the API fails', async () => {
        vi.mocked(listDishes).mockRejectedValue(new Error('down'));

        await renderHome();

        expect(screen.getByRole('alert')).toHaveTextContent('Chưa tải được danh sách món');
        expect(screen.getAllByRole('link', { name: 'Cẩm nang' })).toHaveLength(2);
    });

    it('builds Vietnamese metadata with the root canonical and hreflang alternates', async () => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
        const metadata = await generateMetadata({ params: Promise.resolve({ locale: 'vi' }) });

        expect(metadata.title).toBe('Ẩm thực Hà Nội theo mùa');
        expect(metadata.description).toContain('Xoay bàn ăn');
        expect(metadata.alternates?.canonical).toBe('https://hanoicuisine.test/');
        expect(metadata.alternates?.languages).toEqual({
            vi: 'https://hanoicuisine.test/',
            en: 'https://hanoicuisine.test/en',
            'x-default': 'https://hanoicuisine.test/',
        });
        expect(metadata.openGraph).toMatchObject({ locale: 'vi_VN', url: 'https://hanoicuisine.test/' });
    });

    it('builds English metadata with the /en canonical', async () => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
        const metadata = await generateMetadata({ params: Promise.resolve({ locale: 'en' }) });

        expect(metadata.title).toBe('Hanoi food by season');
        expect(metadata.description).toContain('Spin the table');
        expect(metadata.alternates?.canonical).toBe('https://hanoicuisine.test/en');
        expect(metadata.openGraph).toMatchObject({ locale: 'en_GB', url: 'https://hanoicuisine.test/en' });
    });

    describe('in English', () => {
        it('renders the English showcase and fan with /en links while keeping dish names', async () => {
            await renderHome('en');

            expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
            expect(screen.getByRole('heading', { level: 2, name: 'Phở bò' })).toBeInTheDocument();
            expect(screen.getByText('Seasonal dish · Winter')).toBeInTheDocument();
            expect(screen.getByRole('radiogroup', { name: 'What would you like to eat today?' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: 'Explore Hanoi' })).toBeInTheDocument();

            const fan = screen.getAllByRole('navigation', { name: 'Explore Hanoi' })[0];
            const expected: Array<[string, string, string]> = [
                ['Restaurants', '/en/quan-an', 'Find a great spot →'],
                ['Seasonal dishes', '/en/mon-theo-mua', 'Eat in season →'],
                ['Recipes', '/en/cong-thuc', 'Get cooking →'],
                ['Guides', '/en/cam-nang', 'Read the guides →'],
                ['Day itineraries', '/en/lo-trinh', 'Plan a day →'],
            ];
            for (const [name, href, teaser] of expected) {
                const links = within(fan).getAllByRole('link', { name });
                expect(links).toHaveLength(2);
                links.forEach((link) => expect(link).toHaveAttribute('href', href));
                expect(within(fan).getByText(teaser)).toBeInTheDocument();
            }
        });

        it('shows the English heading and empty state when there are no dishes', async () => {
            vi.mocked(listDishes).mockResolvedValue(page([]));

            await renderHome('en');

            expect(screen.getByRole('heading', { level: 1, name: 'Hanoi food by season' })).toBeInTheDocument();
            expect(screen.getByText('No dishes yet')).toBeInTheDocument();
            expect(screen.getByText('The menu is being updated.')).toBeInTheDocument();
        });

        it('shows the English error state when the API fails', async () => {
            vi.mocked(listDishes).mockRejectedValue(new Error('down'));

            await renderHome('en');

            expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load the dishes. Please try again later.");
            expect(screen.getAllByRole('link', { name: 'Guides' })).toHaveLength(2);
        });
    });
});

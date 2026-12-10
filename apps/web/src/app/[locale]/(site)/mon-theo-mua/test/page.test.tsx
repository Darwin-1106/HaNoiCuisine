// Seasonal dishes page tests: default season from the Hà Nội date, ?mua switching, cards, note, empty states and English UI
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSeason, listSeasons } from '@/lib/api/public';
import { seasons, winter } from '@/test/fixtures';
import { renderWithIntl } from '@/test/intl';
import SeasonPage, { generateMetadata } from '../page';

vi.mock('@/lib/api/public', () => ({ listSeasons: vi.fn(), getSeason: vi.fn() }));

const spring = {
    name: 'Xuân',
    slug: 'xuan',
    dishes: [{ bestMonths: '2-4', dish: { name: 'Bánh cuốn', slug: 'banh-cuon', description: null, image: null } }],
};

async function renderPage(searchParams: Record<string, string | string[]> = {}, locale: 'vi' | 'en' = 'vi') {
    const ui = await SeasonPage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve(searchParams) });
    renderWithIntl(ui, { locale });
}

describe('SeasonPage', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-12-07T05:00:00.000Z'));
        vi.mocked(listSeasons).mockResolvedValue(seasons);
        vi.mocked(getSeason).mockImplementation(async (slug) => (slug === 'xuan' ? spring : winter));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('defaults to the current Hà Nội season and renders its dishes', async () => {
        await renderPage();

        expect(getSeason).toHaveBeenCalledWith('dong');
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Mùa đông Hà Nội: ăn gì cho ấm?');
        const nav = screen.getByRole('navigation', { name: 'Chọn mùa' });
        expect(within(nav).getByRole('link', { name: 'Đông' })).toHaveAttribute('aria-current', 'page');
        expect(within(nav).getByRole('link', { name: 'Xuân' })).toHaveAttribute('href', '/mon-theo-mua?mua=xuan');
        expect(within(nav).getByRole('link', { name: 'Xuân' })).not.toHaveAttribute('aria-current');
        expect(screen.getByRole('link', { name: 'Phở bò' })).toHaveAttribute('href', '/mon-an/pho-bo');
        expect(screen.getByRole('link', { name: 'Xem quán bán món Chả cá' })).toHaveAttribute(
            'href',
            '/quan-an?dish=cha-ca',
        );
        expect(screen.getAllByText('Tháng 10 – 2')).toHaveLength(2);
        expect(screen.getByText(/ngon nhất từ tháng 10 đến tháng 2/)).toHaveTextContent(
            '2 món hợp mùa đông · ngon nhất từ tháng 10 đến tháng 2',
        );
    });

    it('uses the Hà Nội time zone when the UTC date is still the previous month', async () => {
        vi.setSystemTime(new Date('2026-01-31T18:30:00.000Z'));

        await renderPage();

        expect(getSeason).toHaveBeenCalledWith('xuan');
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Mùa xuân Hà Nội');
    });

    it('switches to the season given in ?mua', async () => {
        await renderPage({ mua: 'xuan' });

        expect(getSeason).toHaveBeenCalledWith('xuan');
        expect(screen.getByRole('link', { name: 'Xuân' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'Bánh cuốn' })).toBeInTheDocument();
        expect(screen.getByText('Tháng 2 – 4')).toBeInTheDocument();
    });

    it.each([{ mua: 'khong-co' }, { mua: 'Xuan' }, { mua: '../admin' }, { mua: ['xuan-x', 'ha'] }])(
        'ignores an invalid or unknown season %o',
        async (params) => {
            await renderPage(params);

            expect(getSeason).toHaveBeenCalledTimes(1);
            expect(getSeason).toHaveBeenCalledWith('dong');
        },
    );

    it('omits the month range when dishes peak in different months', async () => {
        vi.mocked(getSeason).mockResolvedValue({
            ...winter,
            dishes: [winter.dishes[0], { ...winter.dishes[1], bestMonths: '11-1' }],
        });

        await renderPage();

        expect(screen.getByText(/2 món/)).not.toHaveTextContent('ngon nhất');
    });

    it('shows an empty state when the season has no dishes', async () => {
        vi.mocked(getSeason).mockResolvedValue({ ...winter, dishes: [] });

        await renderPage();

        expect(screen.getByText('Chưa có món cho mùa đông')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'xem tất cả món ăn' })).toHaveAttribute('href', '/mon-an');
    });

    it('shows an empty state when there are no seasons', async () => {
        vi.mocked(listSeasons).mockResolvedValue([]);

        await renderPage();

        expect(getSeason).not.toHaveBeenCalled();
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Món theo mùa');
        expect(screen.getByText('Chưa có mùa nào')).toBeInTheDocument();
    });
    it('renders the English page with English season names, counts, months and /en links', async () => {
        await renderPage({}, 'en');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
            'Winter in Hanoi: what to eat to stay warm?',
        );
        expect(screen.getByText('Seasonal dishes')).toBeInTheDocument();
        const nav = screen.getByRole('navigation', { name: 'Choose a season' });
        expect(within(nav).getByRole('link', { name: 'Winter' })).toHaveAttribute('aria-current', 'page');
        expect(within(nav).getByRole('link', { name: 'Spring' })).toHaveAttribute('href', '/en/mon-theo-mua?mua=xuan');
        expect(screen.getByRole('link', { name: 'Phở bò' })).toHaveAttribute('href', '/en/mon-an/pho-bo');
        expect(screen.getByRole('link', { name: 'See restaurants serving Chả cá' })).toHaveAttribute(
            'href',
            '/en/quan-an?dish=cha-ca',
        );
        expect(screen.getAllByText('October – February')).toHaveLength(2);
        expect(screen.getByText(/best from October to February/)).toHaveTextContent(
            '2 dishes for winter · best from October to February',
        );
    });

    it('uses the singular English count for one dish', async () => {
        await renderPage({ mua: 'xuan' }, 'en');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
            'Spring in Hanoi: what to eat for something fresh?',
        );
        expect(screen.getByText(/best from February to April/)).toHaveTextContent(
            '1 dish for spring · best from February to April',
        );
    });

    it('shows the English empty states', async () => {
        vi.mocked(getSeason).mockResolvedValue({ ...winter, dishes: [] });

        await renderPage({}, 'en');

        expect(screen.getByText('No dishes for winter yet')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'browse all dishes' })).toHaveAttribute('href', '/en/mon-an');
    });

    it('shows the English page when there are no seasons', async () => {
        vi.mocked(listSeasons).mockResolvedValue([]);

        await renderPage({}, 'en');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Seasonal dishes');
        expect(screen.getByText('No seasons yet')).toBeInTheDocument();
        expect(screen.getByText('The season list is being updated.')).toBeInTheDocument();
    });
});

describe('SeasonPage metadata', () => {
    beforeEach(() => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
    });

    it('builds localized metadata with canonical and hreflang alternates', async () => {
        await expect(generateMetadata({ params: Promise.resolve({ locale: 'vi' }) })).resolves.toMatchObject({
            title: 'Món theo mùa',
            alternates: {
                canonical: 'https://hanoicuisine.test/mon-theo-mua',
                languages: {
                    vi: 'https://hanoicuisine.test/mon-theo-mua',
                    en: 'https://hanoicuisine.test/en/mon-theo-mua',
                    'x-default': 'https://hanoicuisine.test/mon-theo-mua',
                },
            },
        });
        await expect(generateMetadata({ params: Promise.resolve({ locale: 'en' }) })).resolves.toMatchObject({
            title: 'Seasonal dishes',
            description: 'The best Hanoi dishes for spring, summer, autumn and winter, and when to enjoy them.',
            alternates: { canonical: 'https://hanoicuisine.test/en/mon-theo-mua' },
            openGraph: { locale: 'en_GB' },
        });
    });
});

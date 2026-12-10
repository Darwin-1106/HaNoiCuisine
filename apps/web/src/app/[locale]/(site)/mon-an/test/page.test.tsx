// Dish list page tests: cards, search and season filters passed to the API, invalid params, pagination, empty state, English UI
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listDishes, listSeasons } from '@/lib/api/public';
import { bunCha, page, phoBo, seasons } from '@/test/fixtures';
import { renderWithIntl } from '@/test/intl';
import DishesPage, { generateMetadata } from '../page';

vi.mock('@/lib/api/public', () => ({ listDishes: vi.fn(), listSeasons: vi.fn() }));

async function renderPage(searchParams: Record<string, string | string[]> = {}, locale: 'vi' | 'en' = 'vi') {
    const ui = await DishesPage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve(searchParams) });
    renderWithIntl(ui, { locale });
}

describe('DishesPage', () => {
    beforeEach(() => {
        vi.mocked(listDishes).mockResolvedValue(page([bunCha, phoBo]));
        vi.mocked(listSeasons).mockResolvedValue(seasons);
    });

    it('renders the dish cards with season tags and links', async () => {
        await renderPage();

        expect(listDishes).toHaveBeenCalledWith({ q: undefined, season: undefined, page: 1, limit: 12 });
        expect(screen.getByRole('heading', { level: 1, name: 'Món ăn Hà Nội' })).toBeInTheDocument();
        expect(screen.getByText('2 món')).toBeInTheDocument();
        expect(screen.queryByText('phù hợp bộ lọc')).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Phở bò' })).toHaveAttribute('href', '/mon-an/pho-bo');
        expect(screen.getByRole('link', { name: 'Xem quán bán món Bún chả' })).toHaveAttribute(
            'href',
            '/quan-an?dish=bun-cha',
        );
        const list = screen.getByRole('region', { name: 'Danh sách món' });
        expect(within(list).getByText('Mùa đông')).toBeInTheDocument();
        expect(within(list).getByText('Mùa hạ')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Tất cả mùa' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('searchbox', { name: 'Tìm món ăn' })).toHaveValue('');
        expect(screen.getByRole('searchbox', { name: 'Tìm món ăn' })).toHaveAttribute(
            'placeholder',
            'Tìm theo tên món...',
        );
        expect(screen.getByRole('search')).toHaveAttribute('action', '/mon-an');
        const breadcrumb = screen.getByRole('navigation', { name: 'Đường dẫn' });
        expect(within(breadcrumb).getByRole('link', { name: 'Trang chủ' })).toHaveAttribute('href', '/');
        expect(breadcrumb).toHaveTextContent('Trang chủ/Món ăn');
    });

    it('still lists dishes when the season chips cannot be loaded', async () => {
        vi.mocked(listSeasons).mockRejectedValue(new Error('down'));

        await renderPage();

        expect(screen.getByRole('link', { name: 'Phở bò' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Tất cả mùa' })).toBeInTheDocument();
    });

    it('passes the search text, season and page to the API and keeps them in links', async () => {
        vi.mocked(listDishes).mockResolvedValue(page([phoBo], { total: 30, page: 2 }));

        await renderPage({ q: '  phở ', season: 'dong', page: '2' });

        expect(listDishes).toHaveBeenCalledWith({ q: 'phở', season: 'dong', page: 2, limit: 12 });
        expect(screen.getByText('30 món')).toBeInTheDocument();
        expect(screen.getByText('phù hợp bộ lọc')).toBeInTheDocument();
        expect(screen.getByRole('searchbox', { name: 'Tìm món ăn' })).toHaveValue('phở');
        const filters = screen.getByRole('navigation', { name: 'Lọc theo mùa' });
        expect(within(filters).getByRole('link', { name: 'Mùa đông' })).toHaveAttribute('aria-current', 'page');
        expect(within(filters).getByRole('link', { name: 'Mùa hạ' })).toHaveAttribute(
            'href',
            '/mon-an?q=ph%E1%BB%9F&season=ha',
        );
        expect(within(filters).getByRole('link', { name: 'Tất cả mùa' })).toHaveAttribute(
            'href',
            '/mon-an?q=ph%E1%BB%9F',
        );
        const pagination = screen.getByRole('navigation', { name: 'Phân trang' });
        expect(within(pagination).getByRole('link', { name: '3' })).toHaveAttribute(
            'href',
            '/mon-an?q=ph%E1%BB%9F&season=dong&page=3',
        );
        expect(document.querySelector('input[type="hidden"][name="season"]')).toHaveValue('dong');
    });

    it('ignores invalid params', async () => {
        await renderPage({ season: 'Dong<script>', page: '-3', q: '   ' });

        expect(listDishes).toHaveBeenCalledWith({ q: undefined, season: undefined, page: 1, limit: 12 });
    });

    it('cuts the search text to 100 characters', async () => {
        await renderPage({ q: 'a'.repeat(150) });

        expect(listDishes).toHaveBeenCalledWith({ q: 'a'.repeat(100), season: undefined, page: 1, limit: 12 });
    });

    it('shows an empty state with a reset link when filters match nothing', async () => {
        vi.mocked(listDishes).mockResolvedValue(page([]));

        await renderPage({ season: 'thu' });

        expect(screen.getByText('Không tìm thấy món phù hợp')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Xoá bộ lọc' })).toHaveAttribute('href', '/mon-an');
        expect(screen.queryByRole('navigation', { name: 'Phân trang' })).not.toBeInTheDocument();
    });
    it('shows the empty state without a reset link when nothing is filtered', async () => {
        vi.mocked(listDishes).mockResolvedValue(page([]));

        await renderPage();

        expect(screen.getByText('Danh sách món đang được cập nhật.')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Xoá bộ lọc' })).not.toBeInTheDocument();
    });

    it('renders the English page with English labels, season names and /en links', async () => {
        vi.mocked(listDishes).mockResolvedValue(page([bunCha, phoBo], { total: 30, page: 2 }));

        await renderPage({ q: 'phở', season: 'dong', page: '2' }, 'en');

        expect(screen.getByRole('heading', { level: 1, name: 'Hanoi dishes' })).toBeInTheDocument();
        const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
        expect(breadcrumb).toHaveTextContent('Home/Dishes');
        expect(within(breadcrumb).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/en');
        expect(screen.getByRole('search')).toHaveAttribute('action', '/en/mon-an');
        expect(screen.getByRole('searchbox', { name: 'Search dishes' })).toHaveAttribute(
            'placeholder',
            'Search by dish name...',
        );
        expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('type', 'submit');
        expect(screen.getByText('30 dishes')).toBeInTheDocument();
        expect(screen.getByText('match your filters')).toBeInTheDocument();

        const filters = screen.getByRole('navigation', { name: 'Filter by season' });
        expect(within(filters).getByRole('link', { name: 'Winter' })).toHaveAttribute('aria-current', 'page');
        expect(within(filters).getByRole('link', { name: 'Summer' })).toHaveAttribute(
            'href',
            '/en/mon-an?q=ph%E1%BB%9F&season=ha',
        );
        expect(within(filters).getByRole('link', { name: 'All seasons' })).toHaveAttribute(
            'href',
            '/en/mon-an?q=ph%E1%BB%9F',
        );

        const list = screen.getByRole('region', { name: 'Dish list' });
        expect(within(list).getByText('Winter')).toBeInTheDocument();
        expect(within(list).getByText('Summer')).toBeInTheDocument();
        expect(within(list).getByRole('link', { name: 'Phở bò' })).toHaveAttribute('href', '/en/mon-an/pho-bo');
        expect(within(list).getByRole('link', { name: 'See restaurants serving Bún chả' })).toHaveAttribute(
            'href',
            '/en/quan-an?dish=bun-cha',
        );
        expect(within(list).getByRole('link', { name: 'See restaurants serving Bún chả' })).toHaveTextContent(
            'See restaurants serving this dish',
        );
        const pagination = screen.getByRole('navigation', { name: 'Pagination' });
        expect(within(pagination).getByRole('link', { name: '3' })).toHaveAttribute(
            'href',
            '/en/mon-an?q=ph%E1%BB%9F&season=dong&page=3',
        );
    });

    it('shows the English empty states', async () => {
        vi.mocked(listDishes).mockResolvedValue(page([]));

        await renderPage({ season: 'thu' }, 'en');

        expect(screen.getByText('No matching dishes found')).toBeInTheDocument();
        expect(screen.getByText('0 dishes')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Clear filters' })).toHaveAttribute('href', '/en/mon-an');
    });

    it('uses the singular English count for one dish', async () => {
        vi.mocked(listDishes).mockResolvedValue(page([phoBo]));

        await renderPage({}, 'en');

        expect(screen.getByText('1 dish')).toBeInTheDocument();
    });

    it('agrees the English filter note with a single matching dish', async () => {
        vi.mocked(listDishes).mockResolvedValue(page([phoBo]));

        await renderPage({ season: 'dong' }, 'en');

        expect(screen.getByText('1 dish')).toBeInTheDocument();
        expect(screen.getByText('matches your filters')).toBeInTheDocument();
    });
});

describe('DishesPage metadata', () => {
    beforeEach(() => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
    });

    it('builds localized metadata with canonical and hreflang alternates', async () => {
        await expect(generateMetadata({ params: Promise.resolve({ locale: 'vi' }) })).resolves.toMatchObject({
            title: 'Món ăn',
            description: 'Tra cứu món ăn Hà Nội theo tên và theo mùa, kèm quán bán và công thức nấu.',
            alternates: {
                canonical: 'https://hanoicuisine.test/mon-an',
                languages: {
                    vi: 'https://hanoicuisine.test/mon-an',
                    en: 'https://hanoicuisine.test/en/mon-an',
                    'x-default': 'https://hanoicuisine.test/mon-an',
                },
            },
            openGraph: { locale: 'vi_VN' },
        });
        await expect(generateMetadata({ params: Promise.resolve({ locale: 'en' }) })).resolves.toMatchObject({
            title: 'Dishes',
            description: 'Look up Hanoi dishes by name and season, with restaurants that serve them and recipes.',
            alternates: { canonical: 'https://hanoicuisine.test/en/mon-an' },
            openGraph: { locale: 'en_GB' },
        });
    });
});

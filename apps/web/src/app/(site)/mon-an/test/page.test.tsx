// Dish list page tests: cards, search and season filters passed to the API, invalid params, pagination, empty state
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listDishes, listSeasons } from '@/lib/api/public';
import { bunCha, page, phoBo, seasons } from '@/test/fixtures';
import DishesPage from '../page';

vi.mock('@/lib/api/public', () => ({ listDishes: vi.fn(), listSeasons: vi.fn() }));

async function renderPage(searchParams: Record<string, string | string[]> = {}) {
    render(await DishesPage({ searchParams: Promise.resolve(searchParams) }));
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
});

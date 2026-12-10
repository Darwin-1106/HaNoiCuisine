// Recipe list page tests: cards, filter params sent to the API, invalid params ignored, empty state and paging
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listDishes, listRecipes } from '@/lib/api/public';
import type { RecipeSummary } from '@/lib/api/types';
import { bunCha, page, phoBo, phoRecipe } from '@/test/fixtures';
import RecipesPage from '../page';

vi.mock('@/lib/api/public', () => ({ listRecipes: vi.fn(), listDishes: vi.fn() }));

const phoSummary: RecipeSummary = {
    title: phoRecipe.title,
    slug: phoRecipe.slug,
    servings: phoRecipe.servings,
    cookMinutes: phoRecipe.cookMinutes,
    difficulty: phoRecipe.difficulty,
    image: phoRecipe.image,
    dish: phoRecipe.dish,
};

const bunChaRecipe: RecipeSummary = {
    title: 'Bún chả Hà Nội chuẩn vị',
    slug: 'bun-cha-ha-noi',
    servings: 4,
    cookMinutes: 50,
    difficulty: 'EASY',
    image: null,
    dish: { name: 'Bún chả', slug: 'bun-cha' },
};

async function renderPage(searchParams: Record<string, string | string[]> = {}) {
    render(await RecipesPage({ searchParams: Promise.resolve(searchParams) }));
}

describe('RecipesPage', () => {
    beforeEach(() => {
        vi.mocked(listRecipes).mockResolvedValue(page([phoSummary, bunChaRecipe]));
        vi.mocked(listDishes).mockResolvedValue(page([phoBo, bunCha]));
    });

    it('renders the heading, the count and a card per recipe with its facts', async () => {
        await renderPage();

        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Công thức nấu món Hà Nội');
        expect(screen.getByText('2 công thức')).toBeInTheDocument();
        expect(screen.queryByText('phù hợp bộ lọc')).not.toBeInTheDocument();

        const items = screen.getAllByRole('listitem').filter((item) => within(item).queryByRole('article'));
        expect(items).toHaveLength(2);
        const pho = within(items[0]);
        expect(pho.getByRole('link', { name: 'Cách nấu phở bò Hà Nội' })).toHaveAttribute(
            'href',
            '/cong-thuc/cach-nau-pho-bo',
        );
        expect(pho.getByText('4 giờ')).toBeInTheDocument();
        expect(pho.getByText('4 người')).toBeInTheDocument();
        expect(pho.getByText('Khó')).toBeInTheDocument();
        expect(within(items[1]).getByText('50 phút')).toBeInTheDocument();
        expect(within(items[1]).getByText('Dễ')).toBeInTheDocument();
    });

    it('requests the first page with no filters by default', async () => {
        await renderPage();

        expect(listRecipes).toHaveBeenCalledWith({ difficulty: undefined, dish: undefined, page: 1, limit: 12 });
        expect(listDishes).toHaveBeenCalledWith({ limit: 50 });
    });

    it('sends the difficulty in lowercase, the dish slug and the page to the API', async () => {
        await renderPage({ difficulty: 'HARD', dish: 'pho-bo', page: '2' });

        expect(listRecipes).toHaveBeenCalledWith({ difficulty: 'hard', dish: 'pho-bo', page: 2, limit: 12 });
        expect(screen.getByLabelText('Độ khó')).toHaveValue('hard');
        expect(screen.getByLabelText('Món')).toHaveValue('pho-bo');
        expect(screen.getByText('phù hợp bộ lọc')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Xoá bộ lọc' })).toHaveAttribute('href', '/cong-thuc');
    });

    it('ignores invalid difficulty, dish and page values', async () => {
        await renderPage({ difficulty: 'expert', dish: '../admin', page: '0' });

        expect(listRecipes).toHaveBeenCalledWith({ difficulty: undefined, dish: undefined, page: 1, limit: 12 });
        expect(screen.queryByRole('link', { name: 'Xoá bộ lọc' })).not.toBeInTheDocument();
    });

    it('offers every difficulty and every dish in the filter form', async () => {
        await renderPage();

        const form = screen.getByRole('search', { name: 'Lọc công thức' });
        expect(form).toHaveAttribute('action', '/cong-thuc');
        const difficulty = within(form).getByLabelText('Độ khó');
        expect(
            within(difficulty)
                .getAllByRole('option')
                .map((option) => option.textContent),
        ).toEqual(['Mọi độ khó', 'Dễ', 'Vừa', 'Khó']);
        const dish = within(form).getByLabelText('Món');
        expect(within(dish).getByRole('option', { name: 'Phở bò' })).toHaveValue('pho-bo');
        expect(within(dish).getByRole('option', { name: 'Bún chả' })).toHaveValue('bun-cha');
        expect(within(form).getByRole('button', { name: 'Lọc' })).toHaveAttribute('type', 'submit');
    });

    it('still renders when the dish list cannot be loaded', async () => {
        vi.mocked(listDishes).mockRejectedValue(new Error('down'));

        await renderPage();

        expect(within(screen.getByLabelText('Món')).getAllByRole('option')).toHaveLength(1);
        expect(screen.getByRole('link', { name: 'Cách nấu phở bò Hà Nội' })).toBeInTheDocument();
    });

    it('shows an empty state when nothing matches the filters', async () => {
        vi.mocked(listRecipes).mockResolvedValue(page<RecipeSummary>([]));

        await renderPage({ difficulty: 'easy' });

        expect(screen.getByText('Chưa có công thức nào')).toBeInTheDocument();
        expect(screen.getByText('Thử bỏ bớt bộ lọc để xem thêm công thức.')).toBeInTheDocument();
    });

    it('keeps the filters in the pagination links', async () => {
        vi.mocked(listRecipes).mockResolvedValue(page([phoSummary], { total: 30, page: 2 }));

        await renderPage({ difficulty: 'medium', dish: 'pho-bo', page: '2' });

        const nav = screen.getByRole('navigation', { name: 'Phân trang' });
        expect(within(nav).getByRole('link', { name: '2' })).toHaveAttribute('aria-current', 'page');
        expect(within(nav).getByRole('link', { name: '3' })).toHaveAttribute(
            'href',
            '/cong-thuc?difficulty=medium&dish=pho-bo&page=3',
        );
    });
});

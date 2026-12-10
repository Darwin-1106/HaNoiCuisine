// Recipe list page tests: cards, filter params sent to the API, invalid params ignored, empty state, paging, metadata and English UI
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listDishes, listRecipes } from '@/lib/api/public';
import type { RecipeSummary } from '@/lib/api/types';
import { bunCha, page, phoBo, phoRecipe } from '@/test/fixtures';
import { renderWithIntl } from '@/test/intl';
import RecipesPage, { generateMetadata } from '../page';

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

async function renderPage(searchParams: Record<string, string | string[]> = {}, locale: 'vi' | 'en' = 'vi') {
    const ui = await RecipesPage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve(searchParams) });
    renderWithIntl(ui, { locale });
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
        const crumbs = screen.getByRole('navigation', { name: 'Đường dẫn' });
        expect(within(crumbs).getByRole('link', { name: 'Trang chủ' })).toHaveAttribute('href', '/');
        expect(within(crumbs).getByText('Công thức')).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('heading', { level: 2, name: 'Danh sách công thức' })).toHaveClass('sr-only');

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
        expect(pho.getByText('Thời gian:')).toHaveClass('sr-only');
        expect(pho.getByText('Khẩu phần:')).toHaveClass('sr-only');
        expect(pho.getByText('Độ khó:')).toHaveClass('sr-only');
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

    it('promises new recipes when the list is empty without filters', async () => {
        vi.mocked(listRecipes).mockResolvedValue(page<RecipeSummary>([]));

        await renderPage();

        expect(screen.getByText('Chưa có công thức nào')).toBeInTheDocument();
        expect(screen.getByText('Công thức mới sẽ sớm được cập nhật.')).toBeInTheDocument();
        expect(screen.getByText('0 công thức')).toBeInTheDocument();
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

    it('renders the English page with English labels, plural counts and /en links', async () => {
        vi.mocked(listRecipes).mockResolvedValue(page([phoSummary, bunChaRecipe], { total: 30, page: 2 }));

        await renderPage({ difficulty: 'hard', dish: 'pho-bo', page: '2' }, 'en');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Recipes for Hanoi dishes');
        expect(screen.getByRole('heading', { level: 2, name: 'Recipe list' })).toBeInTheDocument();
        const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
        expect(crumbs).toHaveTextContent('Home/Recipes');
        expect(within(crumbs).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/en');
        expect(screen.getByText('30 recipes')).toBeInTheDocument();
        expect(screen.getByText('match your filters')).toBeInTheDocument();

        const form = screen.getByRole('search', { name: 'Filter recipes' });
        expect(form).toHaveAttribute('action', '/en/cong-thuc');
        const difficulty = within(form).getByRole('combobox', { name: 'Difficulty' });
        expect(difficulty).toHaveValue('hard');
        expect(
            within(difficulty)
                .getAllByRole('option')
                .map((option) => option.textContent),
        ).toEqual(['Any difficulty', 'Easy', 'Medium', 'Hard']);
        const dish = within(form).getByRole('combobox', { name: 'Dish' });
        expect(within(dish).getAllByRole('option')[0]).toHaveTextContent('All dishes');
        expect(within(form).getByRole('button', { name: 'Filter' })).toHaveAttribute('type', 'submit');
        expect(within(form).getByRole('link', { name: 'Clear filters' })).toHaveAttribute('href', '/en/cong-thuc');

        const [pho, bun] = screen.getAllByRole('article');
        expect(within(pho).getByRole('link', { name: 'Cách nấu phở bò Hà Nội' })).toHaveAttribute(
            'href',
            '/en/cong-thuc/cach-nau-pho-bo',
        );
        expect(within(pho).getByText('4 hr')).toBeInTheDocument();
        expect(within(pho).getByText('4 people')).toBeInTheDocument();
        expect(within(pho).getByText('Hard')).toBeInTheDocument();
        expect(within(pho).getByText('Time:')).toHaveClass('sr-only');
        expect(within(pho).getByText('Serves:')).toHaveClass('sr-only');
        expect(within(pho).getByText('Difficulty:')).toHaveClass('sr-only');
        expect(within(bun).getByText('50 min')).toBeInTheDocument();
        expect(within(bun).getByText('Easy')).toBeInTheDocument();

        const nav = screen.getByRole('navigation', { name: 'Pagination' });
        expect(within(nav).getByRole('link', { name: '3' })).toHaveAttribute(
            'href',
            '/en/cong-thuc?difficulty=hard&dish=pho-bo&page=3',
        );
    });

    it('shows the English empty state without filters', async () => {
        vi.mocked(listRecipes).mockResolvedValue(page<RecipeSummary>([]));
        await renderPage({}, 'en');

        expect(screen.getByText('No recipes yet')).toBeInTheDocument();
        expect(screen.getByText('New recipes are coming soon.')).toBeInTheDocument();
        expect(screen.getByText('0 recipes')).toBeInTheDocument();
    });

    it('uses the singular English count for one recipe', async () => {
        vi.mocked(listRecipes).mockResolvedValue(page([phoSummary]));
        await renderPage({ difficulty: 'easy' }, 'en');

        expect(screen.getByText('1 recipe')).toBeInTheDocument();
        expect(screen.getByText('matches your filters')).toBeInTheDocument();
    });

    it('shows the filtered English empty state', async () => {
        vi.mocked(listRecipes).mockResolvedValue(page<RecipeSummary>([]));
        await renderPage({ dish: 'pho-bo' }, 'en');

        expect(screen.getByText('Try removing some filters to see more recipes.')).toBeInTheDocument();
    });

    it('builds localized metadata with canonical and hreflang alternates', async () => {
        vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');

        const viMetadata = await generateMetadata({ params: Promise.resolve({ locale: 'vi' }) });
        expect(viMetadata.title).toBe('Công thức');
        expect(viMetadata.alternates?.canonical).toBe('https://hanoicuisine.test/cong-thuc');
        expect(viMetadata.openGraph).toMatchObject({ locale: 'vi_VN' });

        const en = await generateMetadata({ params: Promise.resolve({ locale: 'en' }) });
        expect(en.title).toBe('Recipes');
        expect(en.description).toBe(
            'Cook Hanoi dishes at home, from Phở and Bún chả to Bánh cuốn, filtered by difficulty and dish.',
        );
        expect(en.alternates?.canonical).toBe('https://hanoicuisine.test/en/cong-thuc');
        expect(en.alternates?.languages).toEqual({
            vi: 'https://hanoicuisine.test/cong-thuc',
            en: 'https://hanoicuisine.test/en/cong-thuc',
            'x-default': 'https://hanoicuisine.test/cong-thuc',
        });
        expect(en.openGraph).toMatchObject({ locale: 'en_GB', url: 'https://hanoicuisine.test/en/cong-thuc' });
    });
});

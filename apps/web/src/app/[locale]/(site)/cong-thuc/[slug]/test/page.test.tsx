// Recipe detail page tests: hero facts, dish link, checklist, numbered steps, mobile tabs, other recipes, 404 and English UI
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notFound } from 'next/navigation';
import { getRecipe, listRecipes } from '@/lib/api/public';
import type { RecipeSummary } from '@/lib/api/types';
import { page, phoRecipe } from '@/test/fixtures';
import { renderWithIntl } from '@/test/intl';
import RecipeDetailPage, { generateMetadata } from '../page';

vi.mock('@/lib/api/public', () => ({ getRecipe: vi.fn(), listRecipes: vi.fn() }));
vi.mock('next/navigation', () => ({
    redirect: vi.fn(),
    permanentRedirect: vi.fn(),
    notFound: vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
}));

const phoSummary: RecipeSummary = {
    title: phoRecipe.title,
    slug: phoRecipe.slug,
    servings: phoRecipe.servings,
    cookMinutes: phoRecipe.cookMinutes,
    difficulty: phoRecipe.difficulty,
    image: phoRecipe.image,
    dish: phoRecipe.dish,
};

const chaCa: RecipeSummary = {
    title: 'Chả cá Lã Vọng tại nhà',
    slug: 'cha-ca-la-vong',
    servings: 3,
    cookMinutes: 45,
    difficulty: 'MEDIUM',
    image: null,
    dish: { name: 'Chả cá', slug: 'cha-ca' },
};

const recipe = {
    ...phoRecipe,
    ingredients: [...phoRecipe.ingredients, { name: 'Hành lá', quantity: null, unit: null }],
};

async function renderPage(slug = 'cach-nau-pho-bo', locale: 'vi' | 'en' = 'vi') {
    renderWithIntl(await RecipeDetailPage({ params: Promise.resolve({ locale, slug }) }), { locale });
}

function factLists(): HTMLElement[] {
    return screen.getAllByRole('definition').reduce<HTMLElement[]>((lists, dd) => {
        const dl = dd.closest('dl') as HTMLElement;
        return lists.includes(dl) ? lists : [...lists, dl];
    }, []);
}

function readJsonLd(): Record<string, unknown> {
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);
    return JSON.parse(scripts[0].textContent ?? '');
}

beforeEach(() => {
    vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
});

describe('RecipeDetailPage', () => {
    beforeEach(() => {
        vi.mocked(getRecipe).mockResolvedValue(recipe);
        vi.mocked(listRecipes).mockResolvedValue(page([phoSummary, chaCa]));
    });

    it('renders the title, dish link and cook facts', async () => {
        await renderPage();

        expect(getRecipe).toHaveBeenCalledWith('cach-nau-pho-bo');
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Cách nấu phở bò Hà Nội');
        expect(screen.getByRole('link', { name: 'Món: Phở bò' })).toHaveAttribute('href', '/mon-an/pho-bo');
        const crumbs = screen.getByRole('navigation', { name: 'Đường dẫn' });
        expect(within(crumbs).getByRole('link', { name: 'Công thức' })).toHaveAttribute('href', '/cong-thuc');
        expect(within(crumbs).getByText('Phở bò')).toHaveAttribute('aria-current', 'page');

        const [mobileFacts, desktopFacts] = factLists();
        for (const facts of [mobileFacts, desktopFacts]) {
            expect(
                within(facts)
                    .getAllByRole('term')
                    .map((dt) => dt.textContent),
            ).toEqual(['Thời gian', 'Khẩu phần', 'Độ khó']);
            expect(
                within(facts)
                    .getAllByRole('definition')
                    .map((dd) => dd.textContent),
            ).toEqual(['4 giờ', '4 người', 'Khó']);
        }
        expect(screen.getByRole('link', { name: 'Bắt đầu nấu' })).toHaveAttribute('href', '#cach-lam');
        expect(screen.getByRole('region', { name: 'Nguyên liệu và cách làm' })).toHaveAttribute('id', 'cach-lam');
        expect(screen.getByRole('tablist', { name: 'Nội dung công thức' })).toBeInTheDocument();
    });

    it('shows both sections as plain regions on desktop, where the tabs are hidden', async () => {
        vi.stubGlobal('matchMedia', (query: string) => ({
            matches: query === '(min-width: 1024px)',
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
        }));
        await renderPage();

        expect(screen.queryByRole('tabpanel')).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Nguyên liệu' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Cách làm' })).toBeInTheDocument();
        vi.unstubAllGlobals();
    });

    it('leaves out the cook time when the API has none', async () => {
        vi.mocked(getRecipe).mockResolvedValue({ ...recipe, cookMinutes: null });

        await renderPage();

        expect(screen.queryByText('Thời gian')).not.toBeInTheDocument();
        expect(screen.getAllByText('Khẩu phần')).toHaveLength(2);
    });

    it('lists ingredients with quantity and unit as a checklist that can be ticked', async () => {
        const user = userEvent.setup();
        await renderPage();

        const panel = screen.getByRole('tabpanel', { name: 'Nguyên liệu' });
        expect(within(panel).getByText('cho 4 người')).toBeInTheDocument();
        expect(within(panel).getByText('1 kg')).toBeInTheDocument();
        expect(within(panel).getByText('1 củ')).toBeInTheDocument();

        const boxes = within(panel).getAllByRole('checkbox');
        expect(boxes).toHaveLength(3);
        const bone = within(panel).getByRole('checkbox', { name: /Xương bò/ });
        expect(bone).not.toBeChecked();
        await user.click(bone);
        expect(bone).toBeChecked();
        await user.click(within(panel).getByText('Gừng'));
        expect(within(panel).getByRole('checkbox', { name: /Gừng/ })).toBeChecked();
        expect(within(panel).getByRole('checkbox', { name: 'Hành lá' })).not.toBeChecked();
    });

    it('renders the steps as a numbered list', async () => {
        await renderPage();

        const panel = screen.getByRole('tabpanel', { name: 'Cách làm' });
        const steps = within(within(panel).getByRole('list')).getAllByRole('listitem');
        expect(steps.map((step) => step.textContent)).toEqual([
            '1Bước 1: Chần xương bò.',
            '2Bước 2: Ninh xương 4 tiếng.',
        ]);
    });

    it('marks the Vietnamese recipe content with lang="vi" on English pages only', async () => {
        await renderPage('cach-nau-pho-bo', 'en');

        expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('lang', 'vi');
        expect(screen.getByText('Gừng')).toHaveAttribute('lang', 'vi');
        expect(screen.getByText('Chần xương bò.')).toHaveAttribute('lang', 'vi');
        expect(screen.getByText('Step 1:')).not.toHaveAttribute('lang');
        expect(screen.getByText('Step 1:').closest('[lang]')).toBeNull();
    });

    it('adds no lang attribute to the recipe content on Vietnamese pages', async () => {
        await renderPage();

        expect(screen.getByRole('heading', { level: 1 })).not.toHaveAttribute('lang');
        expect(screen.getByText('Gừng')).not.toHaveAttribute('lang');
        expect(screen.getByText('Chần xương bò.')).not.toHaveAttribute('lang');
    });

    it('switches between ingredients and steps with the mobile tabs, by click and keyboard', async () => {
        const user = userEvent.setup();
        await renderPage();

        const ingredientsTab = screen.getByRole('tab', { name: 'Nguyên liệu · 3' });
        const stepsTab = screen.getByRole('tab', { name: 'Cách làm · 2 bước' });
        const ingredients = screen.getByRole('tabpanel', { name: 'Nguyên liệu' });
        const steps = screen.getByRole('tabpanel', { name: 'Cách làm' });
        expect(ingredientsTab).toHaveAttribute('aria-selected', 'true');
        expect(ingredientsTab).toHaveAttribute('aria-controls', ingredients.id);
        expect(steps).toHaveClass('hidden');
        expect(ingredients).not.toHaveClass('hidden');

        await user.click(stepsTab);
        expect(stepsTab).toHaveAttribute('aria-selected', 'true');
        expect(ingredientsTab).toHaveAttribute('aria-selected', 'false');
        expect(steps).not.toHaveClass('hidden');
        expect(ingredients).toHaveClass('hidden');

        await user.keyboard('{ArrowLeft}');
        expect(ingredientsTab).toHaveFocus();
        expect(ingredientsTab).toHaveAttribute('aria-selected', 'true');
        expect(stepsTab).toHaveAttribute('tabindex', '-1');
    });

    it('opens the steps tab when the page is reached with the start-cooking anchor', async () => {
        window.location.hash = '#cach-lam';
        try {
            await renderPage();
            expect(screen.getByRole('tab', { name: 'Cách làm · 2 bước' })).toHaveAttribute('aria-selected', 'true');
        } finally {
            window.location.hash = '';
        }
    });

    it('shows other recipes without the current one', async () => {
        await renderPage();

        expect(listRecipes).toHaveBeenCalledWith({ limit: 4 });
        const section = screen.getByRole('region', { name: 'Công thức khác' });
        expect(within(section).getAllByRole('article')).toHaveLength(1);
        expect(within(section).getByRole('link', { name: 'Chả cá Lã Vọng tại nhà' })).toHaveAttribute(
            'href',
            '/cong-thuc/cha-ca-la-vong',
        );
    });

    it('hides other recipes when the list fails or has nothing else', async () => {
        vi.mocked(listRecipes).mockRejectedValue(new Error('down'));

        await renderPage();

        expect(screen.queryByRole('region', { name: 'Công thức khác' })).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    });

    it('calls notFound for an unknown slug', async () => {
        vi.mocked(getRecipe).mockResolvedValue(null);

        await expect(renderPage('khong-co')).rejects.toThrow('NEXT_NOT_FOUND');
        expect(notFound).toHaveBeenCalled();
    });

    it('calls notFound without hitting the API for a malformed slug', async () => {
        await expect(renderPage('../admin')).rejects.toThrow('NEXT_NOT_FOUND');
        expect(getRecipe).not.toHaveBeenCalled();
    });

    it('embeds Recipe JSON-LD with ingredients, steps, yield and total time', async () => {
        await renderPage();

        expect(readJsonLd()).toMatchObject({
            '@type': 'Recipe',
            name: 'Cách nấu phở bò Hà Nội',
            url: 'https://hanoicuisine.test/cong-thuc/cach-nau-pho-bo',
            recipeIngredient: ['1 kg Xương bò', '1 củ Gừng', 'Hành lá'],
            recipeInstructions: [
                { '@type': 'HowToStep', position: 1, text: 'Chần xương bò.' },
                { '@type': 'HowToStep', position: 2, text: 'Ninh xương 4 tiếng.' },
            ],
            recipeYield: '4 người',
            totalTime: 'PT4H',
            inLanguage: 'vi-VN',
        });
    });

    it('builds metadata from the recipe', async () => {
        const metadata = await generateMetadata({
            params: Promise.resolve({ locale: 'vi', slug: 'cach-nau-pho-bo' }),
        });

        expect(metadata.title).toBe('Cách nấu phở bò Hà Nội');
        expect(metadata.description).toBe(
            'Cách nấu phở bò Hà Nội: nguyên liệu và các bước nấu Phở bò tại nhà cho 4 người.',
        );
        expect(metadata.alternates?.canonical).toBe('https://hanoicuisine.test/cong-thuc/cach-nau-pho-bo');
        expect(metadata.openGraph).toMatchObject({ title: 'Cách nấu phở bò Hà Nội', locale: 'vi_VN' });
        vi.mocked(getRecipe).mockResolvedValue(null);
        const missing = await generateMetadata({ params: Promise.resolve({ locale: 'vi', slug: 'khong-co' }) });
        expect(missing.title).toBe('Không tìm thấy công thức');
        expect(missing.robots).toMatchObject({ index: false });
    });

    it('builds English metadata with an /en canonical and hreflang alternates', async () => {
        const metadata = await generateMetadata({
            params: Promise.resolve({ locale: 'en', slug: 'cach-nau-pho-bo' }),
        });

        expect(metadata.title).toBe('Cách nấu phở bò Hà Nội');
        expect(metadata.description).toBe(
            'Cách nấu phở bò Hà Nội: ingredients and steps to cook Phở bò at home for 4 people.',
        );
        expect(metadata.alternates?.canonical).toBe('https://hanoicuisine.test/en/cong-thuc/cach-nau-pho-bo');
        expect(metadata.alternates?.languages).toEqual({
            vi: 'https://hanoicuisine.test/cong-thuc/cach-nau-pho-bo',
            en: 'https://hanoicuisine.test/en/cong-thuc/cach-nau-pho-bo',
            'x-default': 'https://hanoicuisine.test/cong-thuc/cach-nau-pho-bo',
        });
        expect(metadata.openGraph).toMatchObject({ locale: 'en_GB', type: 'article' });
        vi.mocked(getRecipe).mockResolvedValue(null);
        const missing = await generateMetadata({ params: Promise.resolve({ locale: 'en', slug: 'khong-co' }) });
        expect(missing.title).toBe('Recipe not found');
    });

    it('renders the English page with English labels, facts, tabs and /en links', async () => {
        const user = userEvent.setup();
        await renderPage('cach-nau-pho-bo', 'en');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Cách nấu phở bò Hà Nội');
        const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
        expect(within(crumbs).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/en');
        expect(within(crumbs).getByRole('link', { name: 'Recipes' })).toHaveAttribute('href', '/en/cong-thuc');
        expect(screen.getByRole('link', { name: 'Dish: Phở bò' })).toHaveAttribute('href', '/en/mon-an/pho-bo');

        for (const facts of factLists()) {
            expect(
                within(facts)
                    .getAllByRole('term')
                    .map((dt) => dt.textContent),
            ).toEqual(['Time', 'Serves', 'Difficulty']);
            expect(
                within(facts)
                    .getAllByRole('definition')
                    .map((dd) => dd.textContent),
            ).toEqual(['4 hr', '4 people', 'Hard']);
        }
        expect(screen.getByRole('link', { name: 'Start cooking' })).toHaveAttribute('href', '#cach-lam');
        expect(screen.getByRole('region', { name: 'Ingredients and method' })).toBeInTheDocument();

        expect(screen.getByRole('tablist', { name: 'Recipe sections' })).toBeInTheDocument();
        const ingredientsTab = screen.getByRole('tab', { name: 'Ingredients · 3' });
        const stepsTab = screen.getByRole('tab', { name: 'Method · 2 steps' });
        expect(ingredientsTab).toHaveAttribute('aria-selected', 'true');
        const ingredients = screen.getByRole('tabpanel', { name: 'Ingredients' });
        expect(within(ingredients).getByText('for 4 people')).toBeInTheDocument();
        await user.click(stepsTab);
        const steps = screen.getByRole('tabpanel', { name: 'Method' });
        expect(
            within(within(steps).getByRole('list'))
                .getAllByRole('listitem')
                .map((step) => step.textContent),
        ).toEqual(['1Step 1: Chần xương bò.', '2Step 2: Ninh xương 4 tiếng.']);

        const others = screen.getByRole('region', { name: 'More recipes' });
        expect(within(others).getByRole('link', { name: 'Chả cá Lã Vọng tại nhà' })).toHaveAttribute(
            'href',
            '/en/cong-thuc/cha-ca-la-vong',
        );
        expect(within(others).getByText('45 min')).toBeInTheDocument();
        expect(within(others).getByText('3 people')).toBeInTheDocument();
        expect(within(others).getByText('Medium')).toBeInTheDocument();

        expect(readJsonLd()).toMatchObject({
            '@type': 'Recipe',
            url: 'https://hanoicuisine.test/en/cong-thuc/cach-nau-pho-bo',
            recipeCuisine: 'Hanoi cuisine',
            recipeYield: '4 servings',
            inLanguage: 'vi-VN',
        });
    });

    it('shows the empty ingredient and step messages', async () => {
        vi.mocked(getRecipe).mockResolvedValue({ ...recipe, ingredients: [], steps: [] });

        await renderPage();
        expect(screen.getByText('Chưa có danh sách nguyên liệu.')).toBeInTheDocument();
        expect(screen.getByText('Chưa có hướng dẫn các bước.')).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Cách làm · 0 bước' })).toBeInTheDocument();
    });

    it('shows the English empty ingredient and step messages', async () => {
        vi.mocked(getRecipe).mockResolvedValue({ ...recipe, servings: 1, ingredients: [], steps: [] });

        await renderPage('cach-nau-pho-bo', 'en');
        expect(screen.getByText('No ingredient list yet.')).toBeInTheDocument();
        expect(screen.getByText('No steps yet.')).toBeInTheDocument();
        expect(screen.getByText('for 1 person')).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Method · 0 steps' })).toBeInTheDocument();
        expect(screen.getAllByText('1 person')).toHaveLength(2);
    });
});

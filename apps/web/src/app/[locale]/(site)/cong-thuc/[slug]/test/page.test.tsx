// Recipe detail page tests: hero facts, dish link, checklist, numbered steps, mobile tabs, other recipes and 404
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notFound } from 'next/navigation';
import { getRecipe, listRecipes } from '@/lib/api/public';
import type { RecipeSummary } from '@/lib/api/types';
import { page, phoRecipe } from '@/test/fixtures';
import RecipeDetailPage, { generateMetadata } from '../page';

vi.mock('@/lib/api/public', () => ({ getRecipe: vi.fn(), listRecipes: vi.fn() }));
vi.mock('next/navigation', () => ({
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

async function renderPage(slug = 'cach-nau-pho-bo') {
    render(await RecipeDetailPage({ params: Promise.resolve({ slug }) }));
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

        const [mobileFacts, desktopFacts] = screen.getAllByRole('definition').reduce<HTMLElement[]>((lists, dd) => {
            const dl = dd.closest('dl') as HTMLElement;
            return lists.includes(dl) ? lists : [...lists, dl];
        }, []);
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
        });
    });

    it('builds metadata from the recipe', async () => {
        const metadata = await generateMetadata({ params: Promise.resolve({ slug: 'cach-nau-pho-bo' }) });

        expect(metadata.title).toBe('Cách nấu phở bò Hà Nội');
        expect(metadata.description).toContain('Phở bò');
        expect(metadata.alternates?.canonical).toBe('https://hanoicuisine.test/cong-thuc/cach-nau-pho-bo');
        expect(metadata.openGraph).toMatchObject({ title: 'Cách nấu phở bò Hà Nội', locale: 'vi_VN' });
        vi.mocked(getRecipe).mockResolvedValue(null);
        expect((await generateMetadata({ params: Promise.resolve({ slug: 'khong-co' }) })).title).toBe(
            'Không tìm thấy công thức',
        );
    });
});

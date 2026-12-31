// Home dish showcase tests: picker radios and keys, table clicks, paging, spin toggle, the detail dialog and English UI
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DishSummary } from '@/lib/api/types';
import { bunCha, phoBo } from '@/test/fixtures';
import { renderWithIntl } from '@/test/intl';
import { HomeDishes } from '../home-dishes';
import { toHomeDish, type HomeDish } from '../home-data';

const extra = (id: number, name: string, slug: string): DishSummary => ({
    ...phoBo,
    id,
    name,
    slug,
    description: null,
    seasons: [],
});

const dishes: HomeDish[] = [
    phoBo,
    bunCha,
    extra(3, 'Chả cá', 'cha-ca'),
    extra(4, 'Bánh cuốn', 'banh-cuon'),
    extra(5, 'Cốm làng Vòng', 'com-lang-vong'),
].map(toHomeDish);

function renderShowcase(initialIndex = 0, list = dishes, locale: 'vi' | 'en' = 'vi') {
    const user = userEvent.setup();
    renderWithIntl(<HomeDishes dishes={list} initialIndex={initialIndex} />, { locale });
    return { user };
}

const radio = (name: string) => screen.getByRole('radio', { name });

function stubReducedMotion(matches: boolean) {
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('HomeDishes', () => {
    it('shows the initial dish with its season eyebrow and checks its radio', () => {
        renderShowcase(1);

        expect(screen.getByRole('heading', { level: 2, name: 'Bún chả' })).toBeInTheDocument();
        expect(screen.getByText('Món theo mùa · Mùa hạ')).toBeInTheDocument();
        expect(radio('Bún chả')).toHaveAttribute('aria-checked', 'true');
        expect(radio('Phở bò')).toHaveAttribute('aria-checked', 'false');
    });

    it('clamps an out-of-range initial index', () => {
        renderShowcase(99);

        expect(screen.getByRole('heading', { level: 2, name: 'Cốm làng Vòng' })).toBeInTheDocument();
    });

    it('uses a plain eyebrow for a dish without a season', () => {
        renderShowcase(2);

        expect(screen.getByText('Món Hà Nội')).toBeInTheDocument();
    });

    it('selects a dish when its radio is clicked and highlights its plate', async () => {
        const { user } = renderShowcase();

        await user.click(radio('Chả cá'));

        expect(screen.getByRole('heading', { level: 2, name: 'Chả cá' })).toBeInTheDocument();
        expect(radio('Chả cá')).toHaveAttribute('aria-checked', 'true');
        const plates = screen.getAllByTestId('home-plate');
        expect(plates[2]).toHaveAttribute('data-selected', 'true');
        expect(plates[0]).not.toHaveAttribute('data-selected');
    });

    it('keeps a single tab stop on the checked radio', () => {
        renderShowcase(1);

        const radios = screen.getAllByRole('radio');
        expect(radios.filter((item) => item.tabIndex === 0)).toEqual([radio('Bún chả')]);
    });

    it('moves selection and focus with the arrow, Home and End keys, wrapping at the ends', async () => {
        const { user } = renderShowcase();

        radio('Phở bò').focus();
        await user.keyboard('{ArrowRight}');
        expect(radio('Bún chả')).toHaveAttribute('aria-checked', 'true');
        expect(radio('Bún chả')).toHaveFocus();

        await user.keyboard('{ArrowLeft}{ArrowLeft}');
        expect(radio('Cốm làng Vòng')).toHaveAttribute('aria-checked', 'true');
        expect(radio('Cốm làng Vòng')).toHaveFocus();

        await user.keyboard('{Home}');
        expect(radio('Phở bò')).toHaveFocus();
        await user.keyboard('{End}');
        expect(radio('Cốm làng Vòng')).toHaveFocus();
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('heading', { level: 2, name: 'Phở bò' })).toBeInTheDocument();
    });

    it('selects a side plate when it is clicked and the next dish when the table is clicked', async () => {
        const { user } = renderShowcase();

        await user.click(screen.getAllByTestId('home-plate')[3]);
        expect(screen.getByRole('heading', { level: 2, name: 'Bánh cuốn' })).toBeInTheDocument();

        await user.click(screen.getByTestId('home-table'));
        expect(screen.getByRole('heading', { level: 2, name: 'Cốm làng Vòng' })).toBeInTheDocument();

        await user.click(screen.getAllByTestId('home-plate')[4]);
        expect(screen.getByRole('heading', { level: 2, name: 'Phở bò' })).toBeInTheDocument();
    });

    it('pages the picker four dishes at a time without changing the selection', async () => {
        const { user } = renderShowcase();

        expect(screen.getByText('Trang 01 / 02')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Trang món sau' }));

        expect(screen.getByText('Trang 02 / 02')).toBeInTheDocument();
        expect(radio('Phở bò')).toHaveAttribute('aria-checked', 'true');
        expect(radio('Cốm làng Vòng')).toHaveAttribute('tabindex', '0');
        expect(radio('Phở bò')).toHaveClass('lg:hidden');

        await user.click(screen.getByRole('button', { name: 'Trang món sau' }));
        expect(screen.getByText('Trang 01 / 02')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Trang món trước' }));
        expect(screen.getByText('Trang 02 / 02')).toBeInTheDocument();
    });

    it('hides paging when every dish fits on one page', () => {
        renderShowcase(0, dishes.slice(0, 4));

        expect(screen.queryByRole('button', { name: 'Trang món sau' })).not.toBeInTheDocument();
        expect(screen.queryByText(/Trang 01/)).not.toBeInTheDocument();
    });

    it('toggles the table spin with an accessible button', async () => {
        const { user } = renderShowcase();

        await user.click(screen.getByRole('button', { name: 'Dừng xoay bàn' }));
        expect(screen.getByRole('button', { name: 'Tiếp tục xoay bàn' })).toBeInTheDocument();
    });

    it('drops the spin toggle when the reader prefers reduced motion', () => {
        stubReducedMotion(true);
        renderShowcase();

        expect(screen.queryByRole('button', { name: 'Dừng xoay bàn' })).not.toBeInTheDocument();
    });

    it('opens the detail dialog with the dish facts and links, then closes on Escape and returns focus', async () => {
        const { user } = renderShowcase();
        const trigger = screen.getByRole('button', { name: 'Xem chi tiết Phở bò' });

        await user.click(trigger);

        const dialog = screen.getByRole('dialog', { name: 'Phở bò' });
        expect(dialog).toHaveAttribute('aria-modal', 'true');
        expect(dialog).toHaveAccessibleDescription(phoBo.description ?? '');
        expect(within(dialog).getByText('Mùa đông')).toBeInTheDocument();
        expect(within(dialog).getByText('Tháng 10 – 2')).toBeInTheDocument();
        expect(within(dialog).getByRole('link', { name: 'Xem trang món' })).toHaveAttribute('href', '/mon-an/pho-bo');
        expect(within(dialog).getByRole('link', { name: 'Tìm quán có món này' })).toHaveAttribute(
            'href',
            '/quan-an?dish=pho-bo',
        );
        expect(within(dialog).getByRole('button', { name: 'Đóng' })).toHaveFocus();

        await user.keyboard('{Escape}');

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(trigger).toHaveFocus();
    });

    it('traps focus inside the dialog in both directions', async () => {
        const { user } = renderShowcase();
        await user.click(screen.getByRole('button', { name: 'Xem chi tiết Phở bò' }));
        const dialog = screen.getByRole('dialog');
        const close = within(dialog).getByRole('button', { name: 'Đóng' });
        const last = within(dialog).getByRole('link', { name: 'Tìm quán có món này' });

        await user.tab({ shift: true });
        expect(last).toHaveFocus();
        await user.tab();
        expect(close).toHaveFocus();
    });

    it('closes the dialog from the close button and the overlay', async () => {
        const { user } = renderShowcase();
        const trigger = screen.getByRole('button', { name: 'Xem chi tiết Phở bò' });

        await user.click(trigger);
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đóng' }));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(trigger).toHaveFocus();

        await user.click(trigger);
        await user.click(screen.getByTestId('dish-dialog-overlay'));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('shows the selected dish in the dialog and omits missing facts', async () => {
        const { user } = renderShowcase();

        await user.click(radio('Chả cá'));
        await user.click(screen.getByRole('button', { name: 'Xem chi tiết Chả cá' }));

        const dialog = screen.getByRole('dialog', { name: 'Chả cá' });
        expect(within(dialog).queryByText('Ngon nhất vào')).not.toBeInTheDocument();
        expect(within(dialog).getByRole('link', { name: 'Xem trang món' })).toHaveAttribute('href', '/mon-an/cha-ca');
    });

    it('labels the selected dish region with the dish name', () => {
        renderShowcase(3);

        expect(screen.getByRole('region', { name: 'Bánh cuốn' })).toBeInTheDocument();
        expect(screen.getByRole('region', { name: 'Bàn xoay món ăn' })).toBeInTheDocument();
    });

    it('leaves dish names and descriptions without a lang attribute on Vietnamese pages', async () => {
        const { user } = renderShowcase();

        await user.click(screen.getByRole('button', { name: 'Xem chi tiết Phở bò' }));

        expect(screen.getByRole('dialog', { name: 'Phở bò' })).toBeInTheDocument();
        expect(document.body.querySelector('[lang]')).toBeNull();
    });

    describe('in English', () => {
        it('marks dish names and the description with lang="vi", but not the interface', async () => {
            const { user } = renderShowcase(0, dishes, 'en');

            const section = screen.getByRole('region', { name: 'Phở bò' });
            expect(within(section).getByRole('heading', { level: 2, name: 'Phở bò' })).toHaveAttribute('lang', 'vi');
            expect(within(section).getByText('Seasonal dish · Winter').closest('[lang]')).toBeNull();
            for (const name of ['Phở bò', 'Bún chả', 'Chả cá', 'Bánh cuốn', 'Cốm làng Vòng']) {
                expect(within(radio(name)).getByText(name)).toHaveAttribute('lang', 'vi');
                expect(radio(name)).not.toHaveAttribute('lang');
            }
            expect(screen.getByRole('radiogroup', { name: 'What would you like to eat today?' })).not.toHaveAttribute(
                'lang',
            );

            await user.click(screen.getByRole('button', { name: 'View details of Phở bò' }));

            const dialog = screen.getByRole('dialog', { name: 'Phở bò' });
            expect(dialog).not.toHaveAttribute('lang');
            expect(within(dialog).getByRole('heading', { level: 2, name: 'Phở bò' })).toHaveAttribute('lang', 'vi');
            expect(within(dialog).getByText(phoBo.description ?? '')).toHaveAttribute('lang', 'vi');
            expect(within(dialog).getByText('Best in').closest('[lang]')).toBeNull();
            expect(within(dialog).getByRole('link', { name: 'View dish page' }).closest('[lang]')).toBeNull();
        });

        it('translates the table, eyebrow, picker and paging while keeping dish names', async () => {
            const { user } = renderShowcase(1, dishes, 'en');

            expect(
                screen.getByRole('heading', { level: 1, name: 'HàNội Cuisine: Hanoi food by season' }),
            ).toBeInTheDocument();
            expect(screen.getByRole('region', { name: 'Rotating dish table' })).toBeInTheDocument();
            expect(screen.getByText(/Choose from the table\./)).toHaveTextContent(
                'Choose from the table.Discover a dish.',
            );
            expect(screen.getByText(/A taste of/)).toHaveTextContent('A taste ofold Hanoi.');
            expect(screen.getByText('Seasonal dish · Summer')).toBeInTheDocument();
            expect(screen.getByRole('radiogroup', { name: 'What would you like to eat today?' })).toBeInTheDocument();
            expect(radio('Bún chả')).toHaveAttribute('aria-checked', 'true');
            expect(screen.getByText('Page 01 / 02')).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Next dishes' }));
            expect(screen.getByText('Page 02 / 02')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Previous dishes' })).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Stop spinning the table' }));
            expect(screen.getByRole('button', { name: 'Resume spinning the table' })).toBeInTheDocument();
        });

        it('uses the plain English eyebrow for a dish without a season', () => {
            renderShowcase(2, dishes, 'en');

            expect(screen.getByText('Hanoi dish')).toBeInTheDocument();
        });

        it('opens an English dialog with English months and /en links', async () => {
            const { user } = renderShowcase(0, dishes, 'en');

            await user.click(screen.getByRole('button', { name: 'View details of Phở bò' }));

            const dialog = screen.getByRole('dialog', { name: 'Phở bò' });
            expect(within(dialog).getByText('Best in')).toBeInTheDocument();
            expect(within(dialog).getByText('Winter')).toBeInTheDocument();
            expect(within(dialog).getByText('October – February')).toBeInTheDocument();
            expect(within(dialog).getByRole('link', { name: 'View dish page' })).toHaveAttribute(
                'href',
                '/en/mon-an/pho-bo',
            );
            expect(within(dialog).getByRole('link', { name: 'Find restaurants serving it' })).toHaveAttribute(
                'href',
                '/en/quan-an?dish=pho-bo',
            );
            expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus();
        });

        it('falls back to the whole season when a dish has no best months', async () => {
            const noMonths = { ...toHomeDish(phoBo), seasons: [{ bestMonths: null, season: phoBo.seasons[0].season }] };
            const { user } = renderShowcase(0, [noMonths], 'en');

            await user.click(screen.getByRole('button', { name: 'View details of Phở bò' }));

            expect(within(screen.getByRole('dialog')).getByText('All season')).toBeInTheDocument();
        });
    });
});

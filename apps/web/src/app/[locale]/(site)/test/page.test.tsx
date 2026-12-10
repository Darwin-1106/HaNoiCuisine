// Home page tests: dish request, season pick, selected dish block, picker, fan links, empty and error states
import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listDishes } from '@/lib/api/public';
import type { DishSummary } from '@/lib/api/types';
import { bunCha, page, phoBo } from '@/test/fixtures';
import HomePage from '../page';

vi.mock('@/lib/api/public', () => ({ listDishes: vi.fn() }));

const banhCuon: DishSummary = {
    ...phoBo,
    id: 4,
    name: 'Bánh cuốn',
    slug: 'banh-cuon',
    seasons: [{ bestMonths: '2-4', season: { name: 'Xuân', slug: 'xuan' } }],
};

async function renderHome() {
    render(await HomePage());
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
});

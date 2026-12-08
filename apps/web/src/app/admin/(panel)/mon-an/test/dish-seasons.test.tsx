// Dish seasons tests: initial switches, PUT with best months on enable, DELETE on disable, months save and errors
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminDishSeasonLink, AdminSeasonListItem } from '@/lib/api/admin-types';
import { DishSeasons } from '../dish-seasons';

const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), refresh }),
}));

const fetchMock = vi.fn();

function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const seasons: AdminSeasonListItem[] = [
    { id: 1, name: 'Xuân', slug: 'xuan', dishCount: 1 },
    { id: 2, name: 'Hạ', slug: 'ha', dishCount: 1 },
    { id: 3, name: 'Thu', slug: 'thu', dishCount: 1 },
    { id: 4, name: 'Đông', slug: 'dong', dishCount: 3 },
];

const links: AdminDishSeasonLink[] = [{ bestMonths: '10-2', season: { id: 4, name: 'Đông', slug: 'dong' } }];

function row(name: string) {
    return screen.getByRole('form', { name: `Mùa ${name}` });
}

function lastRequest() {
    const [url, init] = fetchMock.mock.lastCall as [string, RequestInit];
    return { url, method: init.method, body: init.body ? JSON.parse(String(init.body)) : undefined };
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

describe('DishSeasons', () => {
    it('shows one switch per season, on for linked seasons with their months', () => {
        render(<DishSeasons dishId={3} seasons={seasons} links={links} />);

        expect(screen.getAllByRole('switch')).toHaveLength(4);
        expect(within(row('Đông')).getByRole('switch', { name: 'Đông' })).toBeChecked();
        expect(within(row('Đông')).getByRole('textbox', { name: 'Tháng ngon nhất mùa Đông' })).toHaveValue('10-2');
        expect(within(row('Xuân')).getByRole('switch', { name: 'Xuân' })).not.toBeChecked();
        expect(within(row('Xuân')).getByRole('textbox', { name: 'Tháng ngon nhất mùa Xuân' })).toBeDisabled();
        expect(within(row('Xuân')).queryByRole('button', { name: 'Lưu tháng' })).not.toBeInTheDocument();
    });

    it('links a season with null months when switched on, then allows editing the months', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(200, { dishSeason: { dishId: 3, seasonId: 3, bestMonths: null } }));
        render(<DishSeasons dishId={3} seasons={seasons} links={links} />);

        await user.click(within(row('Thu')).getByRole('switch', { name: 'Thu' }));

        await waitFor(() => expect(within(row('Thu')).getByRole('switch')).toBeChecked());
        const request = lastRequest();
        expect(request.url).toBe('/api/v1/admin/dishes/3/seasons/3');
        expect(request.method).toBe('PUT');
        expect(request.body).toEqual({ bestMonths: null });
        expect(within(row('Thu')).getByRole('textbox')).toBeEnabled();
        expect(screen.getByText('Đã bật mùa Thu.')).toBeInTheDocument();
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('saves trimmed months for a linked season only when they changed', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(200, { dishSeason: { dishId: 3, seasonId: 4, bestMonths: 'Tháng 11 – 2' } }));
        render(<DishSeasons dishId={3} seasons={seasons} links={links} />);
        const save = within(row('Đông')).getByRole('button', { name: 'Lưu tháng' });
        expect(save).toBeDisabled();

        const input = within(row('Đông')).getByRole('textbox');
        await user.clear(input);
        await user.type(input, '  Tháng 11 – 2 ');
        await user.click(save);

        expect(await screen.findByText('Đã lưu tháng cho mùa Đông.')).toBeInTheDocument();
        expect(lastRequest()).toEqual({
            url: '/api/v1/admin/dishes/3/seasons/4',
            method: 'PUT',
            body: { bestMonths: 'Tháng 11 – 2' },
        });
        expect(input).toHaveValue('Tháng 11 – 2');
        expect(save).toBeDisabled();
    });

    it('unlinks a season when switched off', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        render(<DishSeasons dishId={3} seasons={seasons} links={links} />);

        await user.click(within(row('Đông')).getByRole('switch', { name: 'Đông' }));

        await waitFor(() => expect(within(row('Đông')).getByRole('switch')).not.toBeChecked());
        expect(lastRequest()).toEqual({ url: '/api/v1/admin/dishes/3/seasons/4', method: 'DELETE', body: undefined });
        expect(within(row('Đông')).getByRole('textbox')).toBeDisabled();
        expect(screen.getByText('Đã tắt mùa Đông.')).toBeInTheDocument();
    });

    it('rejects months longer than 50 characters before calling the API', async () => {
        const user = userEvent.setup();
        render(<DishSeasons dishId={3} seasons={seasons} links={links} />);
        const input = within(row('Đông')).getByRole('textbox');
        input.removeAttribute('maxLength');

        await user.clear(input);
        await user.type(input, 'x'.repeat(51));
        await user.click(within(row('Đông')).getByRole('button', { name: 'Lưu tháng' }));

        expect(input).toHaveAccessibleDescription('Tháng ngon nhất tối đa 50 ký tự.');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('keeps the switch off and shows the API message when linking fails', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(404, { error: 'Không tìm thấy món ăn hoặc mùa' }));
        render(<DishSeasons dishId={3} seasons={seasons} links={links} />);

        await user.click(within(row('Hạ')).getByRole('switch', { name: 'Hạ' }));

        await waitFor(() =>
            expect(within(row('Hạ')).getByRole('textbox')).toHaveAccessibleDescription(
                'Không tìm thấy món ăn hoặc mùa',
            ),
        );
        expect(within(row('Hạ')).getByRole('switch')).not.toBeChecked();
    });

    it('points to the seasons page when no season exists', () => {
        render(<DishSeasons dishId={3} seasons={[]} links={[]} />);

        expect(screen.getByRole('link', { name: 'Thêm mùa' })).toHaveAttribute('href', '/admin/mua');
        expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    });
});

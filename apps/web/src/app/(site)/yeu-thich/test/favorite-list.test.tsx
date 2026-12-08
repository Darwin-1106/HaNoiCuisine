// Favorite list tests: remove with DELETE then refresh, failures keep the card, expired session prompt
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import type { FavoriteItem } from '@/lib/api/types';
import { FavoriteList } from '../favorite-list';

vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: vi.fn() }));

const refresh = vi.fn();

const items: FavoriteItem[] = [
    { id: 1, slug: 'pho-thin-lo-duc', name: 'Phở Thìn Lò Đúc', address: '13 Lò Đúc', coverImage: null },
    { id: 2, slug: 'bun-cha-huong-lien', name: 'Bún chả Hương Liên', address: '24 Lê Văn Hưu', coverImage: null },
];

function cards() {
    return within(screen.getByRole('list', { name: 'Quán đã lưu' })).queryAllByRole('listitem');
}

describe('FavoriteList', () => {
    beforeEach(() => {
        vi.mocked(useRouter).mockReturnValue({ refresh } as unknown as ReturnType<typeof useRouter>);
    });

    it('removes a favorite with DELETE, hides the card and refreshes', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        const user = userEvent.setup();
        render(<FavoriteList items={items} />);

        await user.click(screen.getByRole('button', { name: 'Bỏ lưu Phở Thìn Lò Đúc' }));

        expect(apiFetch).toHaveBeenCalledWith('/restaurants/pho-thin-lo-duc/favorite', { method: 'DELETE' });
        expect(cards()).toHaveLength(1);
        expect(screen.queryByRole('link', { name: 'Phở Thìn Lò Đúc' })).not.toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('Đã bỏ lưu Phở Thìn Lò Đúc.');
        expect(screen.getByRole('status')).toHaveFocus();
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('keeps the card and shows the API message when removing fails', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(500, 'Lỗi máy chủ'));
        const user = userEvent.setup();
        render(<FavoriteList items={items} />);

        await user.click(screen.getByRole('button', { name: 'Bỏ lưu Phở Thìn Lò Đúc' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Lỗi máy chủ');
        expect(cards()).toHaveLength(2);
        expect(refresh).not.toHaveBeenCalled();
    });

    it('prompts to sign in again when the session expired', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(401, 'Bạn chưa đăng nhập'));
        const user = userEvent.setup();
        render(<FavoriteList items={items} />);

        await user.click(screen.getByRole('button', { name: 'Bỏ lưu Bún chả Hương Liên' }));

        expect(await screen.findByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
            'href',
            '/dang-nhap?next=%2Fyeu-thich',
        );
        expect(cards()).toHaveLength(2);
    });

    it('shows the server list again after a refresh', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        const user = userEvent.setup();
        const { rerender } = render(<FavoriteList items={items} />);
        await user.click(screen.getByRole('button', { name: 'Bỏ lưu Phở Thìn Lò Đúc' }));

        rerender(<FavoriteList items={[items[1], { ...items[0], id: 3, slug: 'cha-ca-la-vong', name: 'Chả cá' }]} />);

        expect(cards()).toHaveLength(2);
        expect(screen.getByRole('link', { name: 'Chả cá' })).toHaveAttribute('href', '/quan-an/cha-ca-la-vong');
    });
});

// Favorite toggle tests: optimistic save and remove, refresh, rollback with the API message, expired session and English UI
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { renderWithIntl } from '@/test/intl';
import { FavoriteToggle } from '../favorite-toggle';

vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
    useRouter: () => ({ refresh }),
    usePathname: () => '/quan-an/pho-thin-lo-duc',
    redirect: vi.fn(),
    permanentRedirect: vi.fn(),
}));

const slug = 'pho-thin-lo-duc';
const path = '/quan-an/pho-thin-lo-duc';

function deferred() {
    let resolve: () => void = () => undefined;
    const promise = new Promise<undefined>((done) => {
        resolve = () => done(undefined);
    });
    return { promise, resolve };
}

describe('FavoriteToggle', () => {
    beforeEach(() => {
        refresh.mockClear();
    });

    it('saves optimistically with PUT and links to the favorites page', async () => {
        const request = deferred();
        vi.mocked(apiFetch).mockReturnValue(request.promise);
        const user = userEvent.setup();
        renderWithIntl(<FavoriteToggle slug={slug} path={path} initialSaved={false} />);
        const button = screen.getByRole('button', { name: 'Lưu quán' });
        expect(button).toHaveAttribute('aria-pressed', 'false');

        await user.click(button);

        expect(button).toHaveAttribute('aria-pressed', 'true');
        expect(apiFetch).toHaveBeenCalledWith('/restaurants/pho-thin-lo-duc/favorite', { method: 'PUT' });
        await user.click(button);
        expect(apiFetch).toHaveBeenCalledTimes(1);

        request.resolve();
        expect(await screen.findByText('Đã lưu vào Yêu thích.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Xem danh sách' })).toHaveAttribute('href', '/yeu-thich');
    });

    it('removes with DELETE when already saved', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        const user = userEvent.setup();
        renderWithIntl(<FavoriteToggle slug={slug} path={path} initialSaved />);

        await user.click(screen.getByRole('button', { name: 'Lưu quán' }));

        expect(apiFetch).toHaveBeenCalledWith('/restaurants/pho-thin-lo-duc/favorite', { method: 'DELETE' });
        expect(await screen.findByText('Đã bỏ lưu quán.')).toBeInTheDocument();
        expect(refresh).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('button', { name: 'Lưu quán' })).toHaveAttribute('aria-pressed', 'false');
        expect(await screen.findByRole('status')).toHaveTextContent('Đã bỏ lưu quán.');
    });

    it('rolls back and shows the API message when saving fails', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(404, 'Không tìm thấy quán'));
        const user = userEvent.setup();
        renderWithIntl(<FavoriteToggle slug={slug} path={path} initialSaved={false} />);

        await user.click(screen.getByRole('button', { name: 'Lưu quán' }));

        expect(await screen.findByText('Không tìm thấy quán')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Lưu quán' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument();
        expect(refresh).not.toHaveBeenCalled();
    });

    it('rolls back and prompts to sign in when the session expired', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(401, 'Bạn chưa đăng nhập'));
        const user = userEvent.setup();
        renderWithIntl(<FavoriteToggle slug={slug} path={path} initialSaved />);

        await user.click(screen.getByRole('button', { name: 'Lưu quán' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Phiên đăng nhập đã hết hạn');
        expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
            'href',
            '/dang-nhap?next=%2Fquan-an%2Fpho-thin-lo-duc',
        );
        expect(screen.getByRole('button', { name: 'Lưu quán' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('shows a network message when the request never reaches the API', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new TypeError('Failed to fetch'));
        const user = userEvent.setup();
        renderWithIntl(<FavoriteToggle slug={slug} path={path} initialSaved={false} />);

        await user.click(screen.getByRole('button', { name: 'Lưu quán' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được máy chủ');
    });

    it('follows the server state after a refresh', () => {
        const { rerender } = renderWithIntl(<FavoriteToggle slug={slug} path={path} initialSaved={false} />);

        rerender(<FavoriteToggle slug={slug} path={path} initialSaved />);

        expect(screen.getByRole('button', { name: 'Lưu quán' })).toHaveAttribute('aria-pressed', 'true');
    });
});

describe('FavoriteToggle in English', () => {
    beforeEach(() => {
        refresh.mockClear();
    });

    it('saves and links to the English favorites page', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        const user = userEvent.setup();
        renderWithIntl(<FavoriteToggle slug={slug} path={path} initialSaved={false} />, { locale: 'en' });

        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(await screen.findByText('Saved to Favourites.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'View list' })).toHaveAttribute('href', '/en/yeu-thich');
    });

    it('removes with the English confirmation', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        const user = userEvent.setup();
        renderWithIntl(<FavoriteToggle slug={slug} path={path} initialSaved />, { locale: 'en' });

        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(await screen.findByText('Removed from Favourites.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('shows an English message instead of the Vietnamese API error', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(500, 'Lỗi máy chủ'));
        const user = userEvent.setup();
        renderWithIntl(<FavoriteToggle slug={slug} path={path} initialSaved={false} />, { locale: 'en' });

        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'The server ran into a problem. Please try again later.',
        );
        expect(screen.queryByText(/Lỗi máy chủ/)).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('shows the English network message', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new TypeError('Failed to fetch'));
        const user = userEvent.setup();
        renderWithIntl(<FavoriteToggle slug={slug} path={path} initialSaved={false} />, { locale: 'en' });

        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't reach the server. Please try again.");
    });
});

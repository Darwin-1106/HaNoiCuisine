// Reviews moderation tests: paging passed to the API, rows, empty and past-end states, confirm-then-delete flow
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminReviewListItem } from '@/lib/api/admin-types';
import * as admin from '@/lib/api/admin';
import { page } from '@/test/fixtures';
import AdminReviewsPage, { dynamic, metadata } from '../page';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return { adminSignInPath: actual.adminSignInPath, orSignIn: actual.orSignIn, getAdminReviews: vi.fn() };
});

const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
    useRouter: () => ({ push: vi.fn(), refresh }),
}));

const fetchMock = vi.fn();

const lanMinh: AdminReviewListItem = {
    id: 41,
    rating: 5,
    comment: 'Nước dùng trong, ngọt xương, thịt bò mềm.',
    createdAt: '2026-11-14T03:00:00.000Z',
    restaurant: { id: 1, name: 'Phở Thìn Lò Đúc', slug: 'pho-thin-lo-duc' },
    user: { name: 'Lan Minh' },
};

const tranKhoa: AdminReviewListItem = {
    ...lanMinh,
    id: 38,
    rating: 4,
    comment: null,
    createdAt: '2026-11-12T20:00:00.000Z',
    restaurant: { id: 2, name: 'Bún chả Hương Liên', slug: 'bun-cha-huong-lien' },
    user: { name: 'Trần Khoa' },
};

function renderPage(searchParams: Record<string, string | string[]> = {}) {
    return AdminReviewsPage({ searchParams: Promise.resolve(searchParams) });
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    vi.mocked(admin.getAdminReviews).mockResolvedValue(page([lanMinh, tranKhoa], { total: 2, limit: 20 }));
});

describe('AdminReviewsPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Đánh giá – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('requests the first page by default and the given page when valid', async () => {
        await renderPage();
        await renderPage({ page: '3' });

        expect(admin.getAdminReviews).toHaveBeenNthCalledWith(1, { page: 1, limit: 20 });
        expect(admin.getAdminReviews).toHaveBeenNthCalledWith(2, { page: 3, limit: 20 });
    });

    it('ignores invalid page values', async () => {
        for (const bad of ['0', '-2', 'abc', '1.5', '10001']) {
            await renderPage({ page: bad });
        }

        for (const call of vi.mocked(admin.getAdminReviews).mock.calls) {
            expect(call[0]).toEqual({ page: 1, limit: 20 });
        }
    });

    it('renders one row per review with author, restaurant link, rating, comment and date', async () => {
        render(await renderPage());

        const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
        expect(rows).toHaveLength(2);
        expect(within(rows[0]).getByText('Lan Minh')).toBeInTheDocument();
        expect(within(rows[0]).getByRole('link', { name: 'Phở Thìn Lò Đúc' })).toHaveAttribute(
            'href',
            '/quan-an/pho-thin-lo-duc',
        );
        expect(within(rows[0]).getByRole('img', { name: '5 trên 5 sao' })).toBeInTheDocument();
        expect(within(rows[0]).getByText('Nước dùng trong, ngọt xương, thịt bò mềm.')).toBeInTheDocument();
        expect(within(rows[0]).getByText('14/11/2026')).toHaveAttribute('datetime', lanMinh.createdAt);
        expect(within(rows[1]).getByText('13/11/2026')).toBeInTheDocument();
        expect(within(rows[1]).getByText('Không có nội dung')).toBeInTheDocument();
        expect(screen.getByText('Hiển thị 1–2 trong 2 đánh giá')).toBeInTheDocument();
    });

    it('shows pagination links when there is more than one page', async () => {
        vi.mocked(admin.getAdminReviews).mockResolvedValue(
            page([lanMinh, tranKhoa], { total: 42, page: 2, limit: 20 }),
        );

        render(await renderPage({ page: '2' }));

        const nav = screen.getByRole('navigation', { name: 'Phân trang' });
        expect(within(nav).getByRole('link', { name: 'Trước' })).toHaveAttribute('href', '/admin/danh-gia');
        expect(within(nav).getByRole('link', { name: 'Sau' })).toHaveAttribute('href', '/admin/danh-gia?page=3');
        expect(screen.getByText('Hiển thị 21–22 trong 42 đánh giá')).toBeInTheDocument();
    });

    it('shows the empty state, and a link back to page one past the end', async () => {
        vi.mocked(admin.getAdminReviews).mockResolvedValueOnce(page([], { total: 0, limit: 20 }));
        const { unmount } = render(await renderPage());
        expect(screen.getByText('Chưa có đánh giá nào.')).toBeInTheDocument();
        unmount();

        vi.mocked(admin.getAdminReviews).mockResolvedValueOnce(page([], { total: 3, page: 9, limit: 20 }));
        render(await renderPage({ page: '9' }));
        expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute('href', '/admin/danh-gia');
    });

    it('redirects to sign-in with the current page as next when the session expired', async () => {
        vi.mocked(admin.getAdminReviews).mockResolvedValue(null);

        await expect(renderPage({ page: '2' })).rejects.toThrow(
            'NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Fdanh-gia%3Fpage%3D2',
        );
    });

    it('deletes a review only after confirmation, then refreshes the list', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        render(await renderPage());

        const trigger = screen.getByRole('button', { name: 'Xoá đánh giá của Lan Minh cho Phở Thìn Lò Đúc' });
        await user.click(trigger);

        const dialog = screen.getByRole('alertdialog', { name: 'Xoá đánh giá này?' });
        expect(dialog).toHaveTextContent('Đánh giá của Lan Minh cho Phở Thìn Lò Đúc sẽ bị xoá vĩnh viễn.');
        expect(fetchMock).not.toHaveBeenCalled();

        await user.click(within(dialog).getByRole('button', { name: 'Xoá vĩnh viễn' }));

        await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('/api/v1/admin/reviews/41');
        expect(init.method).toBe('DELETE');
        expect(new Headers(init.headers).get('X-CSRF-Protection')).toBe('1');
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('cancelling the dialog sends nothing and returns focus to the trigger', async () => {
        const user = userEvent.setup();
        render(await renderPage());

        const trigger = screen.getByRole('button', { name: 'Xoá đánh giá của Trần Khoa cho Bún chả Hương Liên' });
        await user.click(trigger);
        await user.click(screen.getByRole('button', { name: 'Huỷ' }));

        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(trigger).toHaveFocus();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('keeps the dialog open with the API message when the delete fails, and refreshes on 404', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(
            new Response(JSON.stringify({ error: 'Không tìm thấy đánh giá' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' },
            }),
        );
        render(await renderPage());

        await user.click(screen.getByRole('button', { name: 'Xoá đánh giá của Lan Minh cho Phở Thìn Lò Đúc' }));
        await user.click(screen.getByRole('button', { name: 'Xoá vĩnh viễn' }));

        const dialog = await screen.findByRole('alertdialog');
        expect(await within(dialog).findByRole('alert')).toHaveTextContent('Không tìm thấy đánh giá');
        expect(refresh).toHaveBeenCalledTimes(1);
    });
});

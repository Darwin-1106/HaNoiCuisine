// Admin articles list tests: paging passed to the API, status labels, publish switch with confirm-before-unpublish
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminArticleListItem } from '@/lib/api/admin-types';
import * as admin from '@/lib/api/admin';
import { page } from '@/test/fixtures';
import AdminArticlesPage, { dynamic, metadata } from '../page';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return { adminSignInPath: actual.adminSignInPath, orSignIn: actual.orSignIn, getAdminArticles: vi.fn() };
});

const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
    useRouter: () => ({ push: vi.fn(), refresh }),
}));

const fetchMock = vi.fn();

const draft: AdminArticleListItem = {
    id: 7,
    title: 'Một buổi sáng ở phố cổ',
    slug: 'mot-buoi-sang-o-pho-co',
    publishedAt: null,
    createdAt: '2026-11-25T02:00:00.000Z',
};

const published: AdminArticleListItem = {
    id: 3,
    title: 'Ăn sáng ở Hà Nội: nên thử gì?',
    slug: 'an-sang-o-ha-noi',
    publishedAt: '2026-10-01T00:00:00.000Z',
    createdAt: '2026-09-30T08:00:00.000Z',
};

const scheduled: AdminArticleListItem = {
    id: 9,
    title: 'Tết Hà Nội ăn gì?',
    slug: 'tet-ha-noi-an-gi',
    publishedAt: '2099-01-20T01:00:00.000Z',
    createdAt: '2026-11-01T08:00:00.000Z',
};

function renderPage(searchParams: Record<string, string | string[]> = {}) {
    return AdminArticlesPage({ searchParams: Promise.resolve(searchParams) });
}

function rows() {
    return within(screen.getByRole('table')).getAllByRole('row').slice(1);
}

function jsonResponse(status: number, body: unknown) {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    vi.mocked(admin.getAdminArticles).mockResolvedValue(page([draft, published, scheduled], { limit: 20 }));
});

describe('AdminArticlesPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Bài viết – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('requests the first page by default, the given page when valid and ignores invalid pages', async () => {
        await renderPage();
        await renderPage({ page: '2' });
        for (const bad of ['0', '-1', 'abc', '2.5', '10001']) {
            await renderPage({ page: bad });
        }

        const calls = vi.mocked(admin.getAdminArticles).mock.calls.map((call) => call[0]);
        expect(calls[0]).toEqual({ page: 1, limit: 20 });
        expect(calls[1]).toEqual({ page: 2, limit: 20 });
        expect(calls.slice(2)).toEqual(Array(5).fill({ page: 1, limit: 20 }));
    });

    it('renders each article with its status, dates, edit links and publish switch', async () => {
        render(await renderPage());

        const [first, second, third] = rows();
        expect(within(first).getByRole('link', { name: draft.title })).toHaveAttribute('href', '/admin/bai-viet/7');
        expect(within(first).getByText('/cam-nang/mot-buoi-sang-o-pho-co')).toBeInTheDocument();
        expect(within(first).getByText('Bản nháp')).toBeInTheDocument();
        expect(within(first).getByLabelText('Chưa đăng')).toBeInTheDocument();
        expect(within(first).getByText('25/11/2026')).toHaveAttribute('datetime', draft.createdAt);
        expect(within(first).getByRole('switch', { name: `Xuất bản “${draft.title}”` })).toHaveAttribute(
            'aria-checked',
            'false',
        );
        expect(within(first).getByRole('link', { name: `Sửa bài viết ${draft.title}` })).toHaveAttribute(
            'href',
            '/admin/bai-viet/7',
        );

        expect(within(second).getByText('Đã xuất bản')).toBeInTheDocument();
        expect(within(second).getByText('01/10/2026')).toHaveAttribute('datetime', published.publishedAt);
        expect(within(second).getByRole('switch')).toHaveAttribute('aria-checked', 'true');

        expect(within(third).getByText('Đã lên lịch')).toBeInTheDocument();
        expect(within(third).getByRole('switch')).toHaveAttribute('aria-checked', 'false');

        expect(screen.getByRole('link', { name: 'Viết bài mới' })).toHaveAttribute('href', '/admin/bai-viet/moi');
        expect(screen.getByText('Hiển thị 1–3 trong 3 bài viết')).toBeInTheDocument();
    });

    it('publishes a draft straight from the switch and refreshes the list', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        render(await renderPage());

        const toggle = within(rows()[0]).getByRole('switch');
        await user.click(toggle);

        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('/api/v1/admin/articles/7/publication');
        expect(init.method).toBe('PATCH');
        expect(JSON.parse(init.body)).toEqual({ published: true });
        expect(new Headers(init.headers).get('X-CSRF-Protection')).toBe('1');
        expect(toggle).toHaveAttribute('aria-checked', 'true');
    });

    it('reverts the switch and shows the API message when publishing fails', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(jsonResponse(404, { error: 'Không tìm thấy bài viết' }));
        render(await renderPage());

        const toggle = within(rows()[0]).getByRole('switch');
        await user.click(toggle);

        expect(await within(rows()[0]).findByRole('alert')).toHaveTextContent('Không tìm thấy bài viết');
        expect(toggle).toHaveAttribute('aria-checked', 'false');
        expect(refresh).not.toHaveBeenCalled();
    });

    it('asks before taking a published article down and sends nothing when cancelled', async () => {
        const user = userEvent.setup();
        render(await renderPage());

        await user.click(within(rows()[1]).getByRole('switch'));
        const dialog = screen.getByRole('alertdialog', { name: 'Gỡ bài viết xuống?' });
        expect(dialog).toHaveTextContent('ngày đăng sẽ là thời điểm mới');
        await user.click(within(dialog).getByRole('button', { name: 'Huỷ' }));

        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();
        expect(within(rows()[1]).getByRole('switch')).toHaveAttribute('aria-checked', 'true');
    });

    it('unpublishes after confirmation', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        render(await renderPage());

        await user.click(within(rows()[1]).getByRole('switch'));
        await user.click(screen.getByRole('button', { name: 'Gỡ xuống' }));

        await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('/api/v1/admin/articles/3/publication');
        expect(JSON.parse(init.body)).toEqual({ published: false });
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('shows the empty state, and a link back to page one past the end', async () => {
        vi.mocked(admin.getAdminArticles).mockResolvedValueOnce(page([], { total: 0, limit: 20 }));
        const { unmount } = render(await renderPage());
        expect(screen.getByText('Chưa có bài viết nào.')).toBeInTheDocument();
        unmount();

        vi.mocked(admin.getAdminArticles).mockResolvedValueOnce(page([], { total: 4, page: 5, limit: 20 }));
        render(await renderPage({ page: '5' }));
        expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute('href', '/admin/bai-viet');
    });

    it('redirects to sign-in with the current page as next when the session expired', async () => {
        vi.mocked(admin.getAdminArticles).mockResolvedValue(null);

        await expect(renderPage({ page: '3' })).rejects.toThrow(
            'NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Fbai-viet%3Fpage%3D3',
        );
    });
});

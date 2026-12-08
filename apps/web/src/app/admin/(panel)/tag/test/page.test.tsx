// Admin tag list tests: query passed to the API, usage text, search and paging links, edit selection, sign-in redirect
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as admin from '@/lib/api/admin';
import type { AdminTagListItem } from '@/lib/api/admin-types';
import { page } from '@/test/fixtures';
import AdminTagsPage, { dynamic, metadata } from '../page';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return { adminSignInPath: actual.adminSignInPath, orSignIn: actual.orSignIn, getAdminTags: vi.fn() };
});

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
    useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const anSang: AdminTagListItem = { id: 3, name: 'Ăn sáng', slug: 'an-sang', dishCount: 3, restaurantCount: 2 };
const giaTruyen: AdminTagListItem = { id: 5, name: 'Gia truyền', slug: 'gia-truyen', dishCount: 0, restaurantCount: 3 };
const monNuong: AdminTagListItem = { id: 7, name: 'Món nướng', slug: 'mon-nuong', dishCount: 2, restaurantCount: 0 };
const moKhuya: AdminTagListItem = { id: 9, name: 'Mở khuya', slug: 'mo-khuya', dishCount: 0, restaurantCount: 0 };

function renderPage(searchParams: Record<string, string | string[]> = {}) {
    return AdminTagsPage({ searchParams: Promise.resolve(searchParams) });
}

function bodyRows() {
    return within(screen.getByRole('table')).getAllByRole('row').slice(1);
}

beforeEach(() => {
    vi.mocked(admin.getAdminTags).mockResolvedValue(
        page([anSang, giaTruyen, monNuong, moKhuya], { total: 4, limit: 20 }),
    );
});

describe('AdminTagsPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Tag – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('requests the first page without a query by default, and passes a valid query and page', async () => {
        await renderPage();
        await renderPage({ q: '  nướng ', page: '2' });

        expect(admin.getAdminTags).toHaveBeenNthCalledWith(1, { q: undefined, page: 1, limit: 20 });
        expect(admin.getAdminTags).toHaveBeenNthCalledWith(2, { q: 'nướng', page: 2, limit: 20 });
    });

    it('ignores invalid paging and blank queries', async () => {
        const bads: Record<string, string>[] = [{ page: '0' }, { page: 'abc' }, { page: '10001' }, { q: '   ' }];
        for (const bad of bads) {
            await renderPage(bad);
        }

        for (const call of vi.mocked(admin.getAdminTags).mock.calls) {
            expect(call[0]).toEqual({ q: undefined, page: 1, limit: 20 });
        }
    });

    it('renders name, slug and usage joined with a dot, or 0 when unused', async () => {
        render(await renderPage());

        const rows = bodyRows();
        expect(rows).toHaveLength(4);
        expect(within(rows[0]).getByText('Ăn sáng')).toBeInTheDocument();
        expect(within(rows[0]).getByText('an-sang')).toBeInTheDocument();
        expect(within(rows[0]).getByText('2 quán · 3 món')).toBeInTheDocument();
        expect(within(rows[1]).getByText('3 quán')).toBeInTheDocument();
        expect(within(rows[2]).getByText('2 món')).toBeInTheDocument();
        expect(within(rows[3]).getByText('0')).toBeInTheDocument();
        expect(screen.getByText('Hiển thị 1–4 trong 4 tag')).toBeInTheDocument();
    });

    it('links each pencil to the same list with the tag selected, keeping the search and page', async () => {
        render(await renderPage({ q: 'ăn', page: '2' }));

        expect(screen.getByRole('link', { name: 'Sửa tag Ăn sáng' })).toHaveAttribute(
            'href',
            `/admin/tag?q=${encodeURIComponent('ăn')}&page=2&sua=3`,
        );
    });

    it('shows the create form by default', async () => {
        render(await renderPage());

        expect(screen.getByRole('heading', { name: 'Thêm tag' })).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Tên tag' })).toHaveValue('');
        expect(screen.getByRole('button', { name: 'Lưu' })).toBeEnabled();
    });

    it('loads the selected tag into the form when sua matches a listed tag', async () => {
        render(await renderPage({ sua: '7' }));

        expect(screen.getByRole('heading', { name: 'Sửa tag' })).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Tên tag' })).toHaveValue('Món nướng');
        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveValue('mon-nuong');
        expect(screen.getByRole('link', { name: 'Sửa tag Món nướng' })).toHaveAttribute('aria-current', 'true');
        expect(screen.getByRole('link', { name: 'Huỷ sửa' })).toHaveAttribute('href', '/admin/tag');
    });

    it('falls back to the create form when sua is unknown or invalid', async () => {
        render(await renderPage({ sua: '999' }));
        expect(screen.getByRole('heading', { name: 'Thêm tag' })).toBeInTheDocument();
    });

    it('renders the search form with the current query and a clear link', async () => {
        render(await renderPage({ q: 'nướng' }));

        const search = screen.getByRole('search');
        expect(within(search).getByRole('searchbox', { name: 'Tìm tag theo tên' })).toHaveValue('nướng');
        expect(search).toHaveAttribute('action', '/admin/tag');
        expect(within(search).getByRole('link', { name: 'Xoá tìm kiếm' })).toHaveAttribute('href', '/admin/tag');
    });

    it('keeps the search in pagination links', async () => {
        vi.mocked(admin.getAdminTags).mockResolvedValue(page([anSang], { total: 45, page: 2, limit: 20 }));

        render(await renderPage({ q: 'an', page: '2' }));

        const nav = screen.getByRole('navigation', { name: 'Phân trang' });
        expect(within(nav).getByRole('link', { name: 'Sau' })).toHaveAttribute('href', '/admin/tag?q=an&page=3');
    });

    it('shows empty, no-match and past-end states', async () => {
        vi.mocked(admin.getAdminTags).mockResolvedValueOnce(page([], { total: 0, limit: 20 }));
        const first = render(await renderPage());
        expect(screen.getByText('Chưa có tag nào. Thêm tag đầu tiên ở khung bên cạnh.')).toBeInTheDocument();
        first.unmount();

        vi.mocked(admin.getAdminTags).mockResolvedValueOnce(page([], { total: 0, limit: 20 }));
        const second = render(await renderPage({ q: 'xyz' }));
        expect(screen.getByText('Không có tag nào khớp “xyz”.')).toBeInTheDocument();
        second.unmount();

        vi.mocked(admin.getAdminTags).mockResolvedValueOnce(page([], { total: 4, page: 9, limit: 20 }));
        render(await renderPage({ page: '9' }));
        expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute('href', '/admin/tag');
    });

    it('redirects to sign-in with the current path when the session expired', async () => {
        vi.mocked(admin.getAdminTags).mockResolvedValue(null);

        await expect(renderPage({ q: 'an', page: '2' })).rejects.toThrow(
            'NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Ftag%3Fq%3Dan%26page%3D2',
        );
    });
});

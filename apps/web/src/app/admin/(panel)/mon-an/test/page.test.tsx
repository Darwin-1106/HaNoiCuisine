// Dishes list tests: search and paging passed to the API, invalid params ignored, rows, empty states and expiry redirect
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminDishListItem } from '@/lib/api/admin-types';
import * as admin from '@/lib/api/admin';
import { page } from '@/test/fixtures';
import AdminDishesPage, { dynamic, metadata } from '../page';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return { adminSignInPath: actual.adminSignInPath, orSignIn: actual.orSignIn, getAdminDishes: vi.fn() };
});

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
}));

const phoBo: AdminDishListItem = { id: 1, name: 'Phở bò', slug: 'pho-bo', image: null };
const chaCa: AdminDishListItem = { id: 3, name: 'Chả cá', slug: 'cha-ca', image: null };

function renderPage(searchParams: Record<string, string | string[]> = {}) {
    return AdminDishesPage({ searchParams: Promise.resolve(searchParams) });
}

beforeEach(() => {
    vi.mocked(admin.getAdminDishes).mockResolvedValue(page([chaCa, phoBo], { total: 2, limit: 20 }));
});

describe('AdminDishesPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Món ăn – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('requests the first page without a search by default', async () => {
        await renderPage();

        expect(admin.getAdminDishes).toHaveBeenCalledWith({ page: 1, limit: 20, q: undefined });
    });

    it('passes a trimmed search and a valid page to the API', async () => {
        await renderPage({ q: '  phở  ', page: '2' });

        expect(admin.getAdminDishes).toHaveBeenCalledWith({ page: 2, limit: 20, q: 'phở' });
    });

    it('ignores invalid page values, blank searches and caps long searches at 100 characters', async () => {
        for (const bad of ['0', '-1', 'abc', '2.5', '10001']) {
            await renderPage({ page: bad, q: '   ' });
        }
        for (const call of vi.mocked(admin.getAdminDishes).mock.calls) {
            expect(call[0]).toEqual({ page: 1, limit: 20, q: undefined });
        }

        await renderPage({ q: 'a'.repeat(150) });
        expect(vi.mocked(admin.getAdminDishes).mock.lastCall?.[0]).toEqual({ page: 1, limit: 20, q: 'a'.repeat(100) });
    });

    it('renders one row per dish with edit and public links', async () => {
        render(await renderPage());

        expect(screen.getByRole('heading', { level: 1, name: 'Món ăn' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Thêm món' })).toHaveAttribute('href', '/admin/mon-an/moi');

        const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
        expect(rows).toHaveLength(2);
        expect(within(rows[0]).getByRole('link', { name: 'Chả cá' })).toHaveAttribute('href', '/admin/mon-an/3');
        expect(within(rows[0]).getByText('/mon-an/cha-ca')).toBeInTheDocument();
        expect(within(rows[0]).getByRole('link', { name: 'Sửa món Chả cá' })).toHaveAttribute(
            'href',
            '/admin/mon-an/3',
        );
        expect(within(rows[1]).getByRole('link', { name: 'Xem Phở bò trên trang công khai' })).toHaveAttribute(
            'href',
            '/mon-an/pho-bo',
        );
        expect(screen.getByText('Hiển thị 1–2 trong 2 món')).toBeInTheDocument();
    });

    it('keeps the search in the search box and in the pagination links', async () => {
        vi.mocked(admin.getAdminDishes).mockResolvedValue(page([phoBo], { total: 41, page: 2, limit: 20 }));

        render(await renderPage({ q: 'phở', page: '2' }));

        const search = screen.getByRole('search', { name: 'Tìm món ăn' });
        expect(within(search).getByRole('searchbox', { name: 'Tìm theo tên món' })).toHaveValue('phở');
        expect(within(search).getByRole('link', { name: 'Xoá tìm kiếm' })).toHaveAttribute('href', '/admin/mon-an');
        const nav = screen.getByRole('navigation', { name: 'Phân trang' });
        expect(within(nav).getByRole('link', { name: 'Trước' })).toHaveAttribute('href', '/admin/mon-an?q=ph%E1%BB%9F');
        expect(within(nav).getByRole('link', { name: 'Sau' })).toHaveAttribute(
            'href',
            '/admin/mon-an?q=ph%E1%BB%9F&page=3',
        );
    });

    it('shows the empty, no-match and past-end states', async () => {
        vi.mocked(admin.getAdminDishes).mockResolvedValueOnce(page([], { total: 0, limit: 20 }));
        const first = render(await renderPage());
        expect(screen.getByText('Chưa có món nào.')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Xoá tìm kiếm' })).not.toBeInTheDocument();
        first.unmount();

        vi.mocked(admin.getAdminDishes).mockResolvedValueOnce(page([], { total: 0, limit: 20 }));
        const second = render(await renderPage({ q: 'pizza' }));
        expect(screen.getByText('Không tìm thấy món nào có tên chứa “pizza”.')).toBeInTheDocument();
        second.unmount();

        vi.mocked(admin.getAdminDishes).mockResolvedValueOnce(page([], { total: 3, page: 9, limit: 20 }));
        render(await renderPage({ q: 'phở', page: '9' }));
        expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute(
            'href',
            '/admin/mon-an?q=ph%E1%BB%9F',
        );
    });

    it('redirects to sign-in with the current search and page when the session expired', async () => {
        vi.mocked(admin.getAdminDishes).mockResolvedValue(null);

        await expect(renderPage({ q: 'bún', page: '2' })).rejects.toThrow(
            `NEXT_REDIRECT /admin/dang-nhap?next=${encodeURIComponent('/admin/mon-an?q=b%C3%BAn&page=2')}`,
        );
    });
});

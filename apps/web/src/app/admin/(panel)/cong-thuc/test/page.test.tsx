// Recipe list tests: search and paging passed to the API, invalid params ignored, rows, empty states and expiry redirect
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminRecipeSummary } from '@/lib/api/admin-types';
import * as admin from '@/lib/api/admin';
import { page } from '@/test/fixtures';
import AdminRecipesPage, { dynamic, metadata } from '../page';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return { adminSignInPath: actual.adminSignInPath, orSignIn: actual.orSignIn, getAdminRecipes: vi.fn() };
});

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
}));

const phoBo: AdminRecipeSummary = {
    id: 1,
    title: 'Cách nấu phở bò Hà Nội',
    slug: 'cach-nau-pho-bo',
    servings: 4,
    cookMinutes: 240,
    difficulty: 'HARD',
    image: null,
    dish: { id: 1, name: 'Phở bò', slug: 'pho-bo' },
};

const bunCha: AdminRecipeSummary = {
    id: 4,
    title: 'Bún chả Hà Nội chuẩn vị',
    slug: 'bun-cha',
    servings: 2,
    cookMinutes: null,
    difficulty: 'EASY',
    image: null,
    dish: { id: 2, name: 'Bún chả', slug: 'bun-cha' },
};

function renderPage(searchParams: Record<string, string | string[]> = {}) {
    return AdminRecipesPage({ searchParams: Promise.resolve(searchParams) });
}

beforeEach(() => {
    vi.mocked(admin.getAdminRecipes).mockResolvedValue(page([bunCha, phoBo], { total: 2, limit: 20 }));
});

describe('AdminRecipesPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Công thức – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('requests the first page without a search by default', async () => {
        await renderPage();

        expect(admin.getAdminRecipes).toHaveBeenCalledWith({ page: 1, limit: 20, q: undefined });
    });

    it('passes a trimmed search and a valid page to the API', async () => {
        await renderPage({ q: '  phở  ', page: '3' });

        expect(admin.getAdminRecipes).toHaveBeenCalledWith({ page: 3, limit: 20, q: 'phở' });
    });

    it('ignores invalid pages and blank searches, and caps the search at 100 characters', async () => {
        for (const bad of ['0', '-2', 'abc', '1.5', '10001']) {
            await renderPage({ page: bad, q: '  ' });
        }
        for (const call of vi.mocked(admin.getAdminRecipes).mock.calls) {
            expect(call[0]).toEqual({ page: 1, limit: 20, q: undefined });
        }

        await renderPage({ q: 'b'.repeat(140) });
        expect(vi.mocked(admin.getAdminRecipes).mock.lastCall?.[0]).toEqual({
            page: 1,
            limit: 20,
            q: 'b'.repeat(100),
        });
    });

    it('renders one row per recipe with dish, time, servings, difficulty and edit links', async () => {
        render(await renderPage());

        expect(screen.getByRole('heading', { level: 1, name: 'Công thức' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Thêm công thức' })).toHaveAttribute('href', '/admin/cong-thuc/moi');
        const table = screen.getByRole('table', { name: 'Danh sách công thức, trang 1' });
        const headers = within(table)
            .getAllByRole('columnheader')
            .map((cell) => cell.textContent);
        expect(headers).toEqual(['Công thức', 'Món', 'Thời gian', 'Khẩu phần', 'Độ khó', 'Thao tác']);

        const rows = within(table).getAllByRole('row').slice(1);
        expect(rows).toHaveLength(2);
        expect(within(rows[0]).getByRole('link', { name: 'Bún chả Hà Nội chuẩn vị' })).toHaveAttribute(
            'href',
            '/admin/cong-thuc/4',
        );
        expect(within(rows[0]).getByText('Chưa rõ')).toBeInTheDocument();
        expect(within(rows[0]).getByText('2 người')).toBeInTheDocument();
        expect(within(rows[0]).getByText('Dễ')).toBeInTheDocument();

        expect(within(rows[1]).getByText('/cong-thuc/cach-nau-pho-bo')).toBeInTheDocument();
        expect(within(rows[1]).getByText('Phở bò')).toBeInTheDocument();
        expect(within(rows[1]).getByText('240 phút')).toBeInTheDocument();
        expect(within(rows[1]).getByText('4 người')).toBeInTheDocument();
        expect(within(rows[1]).getByText('Khó')).toBeInTheDocument();
        expect(within(rows[1]).getByRole('link', { name: 'Sửa Cách nấu phở bò Hà Nội' })).toHaveAttribute(
            'href',
            '/admin/cong-thuc/1',
        );
        expect(screen.getByText('Hiển thị 1–2 trong 2 công thức')).toBeInTheDocument();
    });

    it('labels the search box and keeps the current search in it with a clear link', async () => {
        render(await renderPage({ q: 'phở' }));

        const search = screen.getByRole('searchbox', { name: 'Tìm công thức theo tiêu đề' });
        expect(search).toHaveValue('phở');
        expect(search.closest('form')).toHaveAttribute('action', '/admin/cong-thuc');
        expect(screen.getByRole('link', { name: 'Xoá tìm kiếm' })).toHaveAttribute('href', '/admin/cong-thuc');
        expect(screen.getByRole('table', { name: 'Công thức khớp “phở”, trang 1' })).toBeInTheDocument();
    });

    it('shows the empty states for no recipes, no match and a page past the end', async () => {
        vi.mocked(admin.getAdminRecipes).mockResolvedValue(page([], { total: 0, limit: 20 }));
        const { unmount } = render(await renderPage());
        expect(screen.getByText('Chưa có công thức nào.')).toBeInTheDocument();
        unmount();

        const second = render(await renderPage({ q: 'xyz' }));
        expect(screen.getByText('Không có công thức nào khớp “xyz”.')).toBeInTheDocument();
        second.unmount();

        vi.mocked(admin.getAdminRecipes).mockResolvedValue(page([], { total: 2, page: 9, limit: 20 }));
        render(await renderPage({ page: '9', q: 'phở' }));
        expect(screen.getByText(/Trang này không còn công thức/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute(
            'href',
            '/admin/cong-thuc?q=ph%E1%BB%9F',
        );
    });

    it('redirects to sign-in with the current path when the session expired', async () => {
        vi.mocked(admin.getAdminRecipes).mockResolvedValue(null);

        await expect(renderPage({ q: 'phở', page: '2' })).rejects.toThrow(
            `NEXT_REDIRECT /admin/dang-nhap?next=${encodeURIComponent('/admin/cong-thuc?q=ph%E1%BB%9F&page=2')}`,
        );
    });
});

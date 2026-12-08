// Admin users tests: query passed to the API, role and count cells, no private data, search, paging and redirect
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as admin from '@/lib/api/admin';
import type { AdminUserListItem } from '@/lib/api/admin-types';
import { page } from '@/test/fixtures';
import AdminUsersPage, { dynamic, metadata } from '../page';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return { adminSignInPath: actual.adminSignInPath, orSignIn: actual.orSignIn, getAdminUsers: vi.fn() };
});

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
}));

const adminUser: AdminUserListItem = {
    id: 1,
    name: 'Admin',
    role: 'ADMIN',
    createdAt: '2026-10-21T02:00:00.000Z',
    reviewCount: 0,
    favoriteCount: 0,
};

const lanMinh: AdminUserListItem = {
    id: 2,
    name: 'Lan Minh',
    role: 'USER',
    createdAt: '2026-11-01T18:30:00.000Z',
    reviewCount: 3,
    favoriteCount: 1250,
};

function renderPage(searchParams: Record<string, string | string[]> = {}) {
    return AdminUsersPage({ searchParams: Promise.resolve(searchParams) });
}

beforeEach(() => {
    vi.mocked(admin.getAdminUsers).mockResolvedValue(page([lanMinh, adminUser], { total: 2, limit: 20 }));
});

describe('AdminUsersPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Người dùng – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('passes the trimmed query and a valid page, and ignores invalid ones', async () => {
        await renderPage();
        await renderPage({ q: ' Lan ', page: '3' });
        await renderPage({ q: ['Minh', 'x'], page: '-1' });

        expect(admin.getAdminUsers).toHaveBeenNthCalledWith(1, { q: undefined, page: 1, limit: 20 });
        expect(admin.getAdminUsers).toHaveBeenNthCalledWith(2, { q: 'Lan', page: 3, limit: 20 });
        expect(admin.getAdminUsers).toHaveBeenNthCalledWith(3, { q: 'Minh', page: 1, limit: 20 });
    });

    it('renders name, role pill, join date and counts, without any action', async () => {
        render(await renderPage());

        const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
        expect(rows).toHaveLength(2);
        expect(within(rows[0]).getByText('Lan Minh')).toBeInTheDocument();
        expect(within(rows[0]).getByText('Người dùng')).toBeInTheDocument();
        expect(within(rows[0]).getByText('02/11/2026')).toHaveAttribute('datetime', lanMinh.createdAt);
        expect(within(rows[0]).getByText('3')).toBeInTheDocument();
        expect(within(rows[0]).getByText('1.250')).toBeInTheDocument();
        expect(within(rows[1]).getByText('Quản trị')).toBeInTheDocument();
        expect(within(screen.getByRole('table')).queryByRole('button')).not.toBeInTheDocument();
        expect(within(screen.getByRole('table')).queryByRole('link')).not.toBeInTheDocument();
        expect(screen.getByText('Hiển thị 1–2 trong 2 người dùng')).toBeInTheDocument();
    });

    it('states that the list is read-only and never shows emails', async () => {
        render(await renderPage());

        expect(screen.getByRole('status')).toHaveTextContent('Chỉ xem.');
        expect(document.body.textContent).not.toMatch(/@/);
    });

    it('renders the search with the current query and keeps it in pagination links', async () => {
        vi.mocked(admin.getAdminUsers).mockResolvedValue(page([lanMinh], { total: 41, page: 1, limit: 20 }));

        render(await renderPage({ q: 'Lan' }));

        expect(screen.getByRole('searchbox', { name: 'Tìm người dùng theo tên' })).toHaveValue('Lan');
        const nav = screen.getByRole('navigation', { name: 'Phân trang' });
        expect(within(nav).getByRole('link', { name: 'Sau' })).toHaveAttribute(
            'href',
            '/admin/nguoi-dung?q=Lan&page=2',
        );
    });

    it('shows empty, no-match and past-end states', async () => {
        vi.mocked(admin.getAdminUsers).mockResolvedValueOnce(page([], { total: 0, limit: 20 }));
        const first = render(await renderPage());
        expect(screen.getByText('Chưa có người dùng nào.')).toBeInTheDocument();
        first.unmount();

        vi.mocked(admin.getAdminUsers).mockResolvedValueOnce(page([], { total: 0, limit: 20 }));
        const second = render(await renderPage({ q: 'Zed' }));
        expect(screen.getByText('Không có người dùng nào khớp “Zed”.')).toBeInTheDocument();
        second.unmount();

        vi.mocked(admin.getAdminUsers).mockResolvedValueOnce(page([], { total: 2, page: 5, limit: 20 }));
        render(await renderPage({ q: 'Lan', page: '5' }));
        expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute('href', '/admin/nguoi-dung?q=Lan');
    });

    it('redirects to sign-in with the current path when the session expired', async () => {
        vi.mocked(admin.getAdminUsers).mockResolvedValue(null);

        await expect(renderPage({ q: 'Lan Minh' })).rejects.toThrow(
            'NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Fnguoi-dung%3Fq%3DLan%2BMinh',
        );
    });
});

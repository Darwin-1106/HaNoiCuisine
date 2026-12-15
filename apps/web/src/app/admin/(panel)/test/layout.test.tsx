// Admin guard tests: signed-out visitors go to sign-in, non-admins get a calm 403, admins get the shell
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PublicUser } from '@/lib/api/types';
import { getCurrentUser } from '@/lib/auth';
import AdminPanelLayout, { dynamic } from '../layout';

vi.mock('@/lib/auth', () => ({ getCurrentUser: vi.fn() }));

const requestHeaders = new Headers();

vi.mock('next/headers', () => ({
    headers: async () => requestHeaders,
}));

const redirect = vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
});

vi.mock('next/navigation', () => ({
    redirect: (url: string) => redirect(url),
    usePathname: () => '/admin/danh-gia',
    useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
}));

const admin: PublicUser = { id: 1, email: 'admin@vidu.test', name: 'Lan Quản Trị', role: 'ADMIN' };

beforeEach(() => {
    requestHeaders.delete('x-admin-path');
    redirect.mockImplementation((url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    });
});

describe('AdminPanelLayout', () => {
    it('renders per request', () => {
        expect(dynamic).toBe('force-dynamic');
    });

    it('redirects a signed-out visitor to the admin sign-in page', async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);

        await expect(AdminPanelLayout({ children: <p>Bí mật</p> })).rejects.toThrow(
            'NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin',
        );
        expect(redirect).toHaveBeenCalledWith('/admin/dang-nhap?next=%2Fadmin');
    });

    it('sends a signed-out visitor back to the requested admin page and query after sign-in', async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);
        requestHeaders.set('x-admin-path', '/admin/mon-an?q=pho&page=2');

        await expect(AdminPanelLayout({ children: <p>Bí mật</p> })).rejects.toThrow(
            'NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Fmon-an%3Fq%3Dpho%26page%3D2',
        );
    });

    it.each(['https://evil.example/admin', '//evil.example/admin', '/quan-an', '/admin/dang-nhap?next=/admin', ''])(
        'falls back to the admin home for the unsafe requested path %j',
        async (path) => {
            vi.mocked(getCurrentUser).mockResolvedValue(null);
            requestHeaders.set('x-admin-path', path);

            await expect(AdminPanelLayout({ children: <p>Bí mật</p> })).rejects.toThrow(
                'NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin',
            );
            expect(redirect).toHaveBeenLastCalledWith('/admin/dang-nhap?next=%2Fadmin');
        },
    );

    it('shows a 403 message with a link home to a signed-in non-admin, without the panel content', async () => {
        vi.mocked(getCurrentUser).mockResolvedValue({ ...admin, role: 'USER', name: 'Khách' });

        render(await AdminPanelLayout({ children: <p>Bí mật</p> }));

        expect(screen.getByRole('heading', { level: 1, name: 'Bạn không có quyền truy cập' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Về trang chủ' })).toHaveAttribute('href', '/');
        expect(screen.queryByText('Bí mật')).not.toBeInTheDocument();
        expect(screen.queryByRole('navigation', { name: 'Quản trị' })).not.toBeInTheDocument();
        expect(redirect).not.toHaveBeenCalled();
    });

    it('renders the shell with navigation, the admin name, sign-out and the page content for an admin', async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(admin);

        render(await AdminPanelLayout({ children: <p>Nội dung trang</p> }));

        expect(screen.getByText('Nội dung trang')).toBeInTheDocument();
        expect(screen.getByText('Lan Quản Trị')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeInTheDocument();
        const nav = screen.getByRole('navigation', { name: 'Quản trị' });
        expect(nav).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Đánh giá' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'Tổng quan' })).not.toHaveAttribute('aria-current');
    });
});

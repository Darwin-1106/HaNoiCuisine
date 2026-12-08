// Admin sign-in page tests: signed-in admins skip the form, everyone else sees it with a safe next path
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { readCurrentUser } from '@/components/layout/current-user';
import { adminNextPath } from '../next-path';
import AdminSignInPage, { dynamic, metadata } from '../page';

vi.mock('@/components/layout/current-user', () => ({ readCurrentUser: vi.fn() }));

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
    useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

function renderPage(searchParams: Record<string, string | string[]> = {}) {
    return AdminSignInPage({ searchParams: Promise.resolve(searchParams) });
}

describe('AdminSignInPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Đăng nhập – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('redirects a signed-in admin to the requested admin page', async () => {
        vi.mocked(readCurrentUser).mockResolvedValue({ id: 1, email: 'a@vidu.test', name: 'A', role: 'ADMIN' });

        await expect(renderPage({ next: '/admin/quan-an' })).rejects.toThrow('NEXT_REDIRECT /admin/quan-an');
    });

    it('shows the form to signed-out visitors and to non-admins', async () => {
        vi.mocked(readCurrentUser).mockResolvedValueOnce(null);
        const { unmount } = render(await renderPage());
        expect(screen.getByRole('heading', { level: 1, name: 'Đăng nhập quản trị' })).toBeInTheDocument();
        unmount();

        vi.mocked(readCurrentUser).mockResolvedValueOnce({ id: 2, email: 'u@vidu.test', name: 'U', role: 'USER' });
        render(await renderPage());
        expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeInTheDocument();
    });
});

describe('adminNextPath', () => {
    it('keeps admin paths with their query', () => {
        expect(adminNextPath('/admin')).toBe('/admin');
        expect(adminNextPath('/admin/danh-gia?page=2')).toBe('/admin/danh-gia?page=2');
        expect(adminNextPath(['/admin/tag', '/x'])).toBe('/admin/tag');
    });

    it('falls back to /admin for missing, external, non-admin or sign-in targets', () => {
        for (const bad of [
            undefined,
            null,
            '',
            'https://evil.example/admin',
            '//evil.example/admin',
            '/\\evil.example',
            '/quan-an',
            '/administrator',
            '/admin/dang-nhap',
            '/admin/dang-nhap?next=/admin',
        ]) {
            expect(adminNextPath(bad)).toBe('/admin');
        }
    });
});

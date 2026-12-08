// Restaurant list tests: paging passed to the API, district names joined, visibility switches, empty states and expiry redirect
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as admin from '@/lib/api/admin';
import { page } from '@/test/fixtures';
import AdminRestaurantsPage, { dynamic, metadata } from '../page';
import { districts, restaurantItems } from './fixtures';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return {
        adminSignInPath: actual.adminSignInPath,
        orSignIn: actual.orSignIn,
        getAdminRestaurants: vi.fn(),
        getAdminDistricts: vi.fn(),
    };
});

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
    useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
    usePathname: () => '/admin/quan-an',
}));

function renderPage(searchParams: Record<string, string | string[]> = {}) {
    return AdminRestaurantsPage({ searchParams: Promise.resolve(searchParams) });
}

beforeEach(() => {
    vi.mocked(admin.getAdminRestaurants).mockResolvedValue(page(restaurantItems, { total: 2, limit: 20 }));
    vi.mocked(admin.getAdminDistricts).mockResolvedValue(districts);
});

describe('AdminRestaurantsPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Quán ăn – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('requests the first page by default and a valid page when asked', async () => {
        await renderPage();
        expect(admin.getAdminRestaurants).toHaveBeenLastCalledWith({ page: 1, limit: 20 });

        await renderPage({ page: '3' });
        expect(admin.getAdminRestaurants).toHaveBeenLastCalledWith({ page: 3, limit: 20 });
        expect(admin.getAdminDistricts).toHaveBeenCalledTimes(2);
    });

    it('ignores invalid page values', async () => {
        for (const bad of ['0', '-2', 'abc', '1.5', '10001']) {
            await renderPage({ page: bad });
        }
        for (const call of vi.mocked(admin.getAdminRestaurants).mock.calls) {
            expect(call[0]).toEqual({ page: 1, limit: 20 });
        }
    });

    it('renders one row per restaurant with district name, address, switch and edit link', async () => {
        render(await renderPage());

        expect(screen.getByRole('heading', { level: 1, name: 'Quán ăn' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Thêm quán' })).toHaveAttribute('href', '/admin/quan-an/moi');

        const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
        expect(rows).toHaveLength(2);
        expect(within(rows[0]).getByRole('link', { name: 'Phở Thìn Lò Đúc' })).toHaveAttribute(
            'href',
            '/admin/quan-an/1',
        );
        expect(within(rows[0]).getByText('/quan-an/pho-thin-lo-duc')).toBeInTheDocument();
        expect(within(rows[0]).getByText('Hai Bà Trưng')).toBeInTheDocument();
        expect(within(rows[0]).getByText('13 Lò Đúc')).toBeInTheDocument();
        expect(within(rows[0]).getByRole('switch', { name: 'Hiển thị công khai: Phở Thìn Lò Đúc' })).toHaveAttribute(
            'aria-checked',
            'true',
        );
        expect(within(rows[0]).getByRole('link', { name: 'Sửa Phở Thìn Lò Đúc' })).toHaveAttribute(
            'href',
            '/admin/quan-an/1',
        );

        expect(within(rows[1]).getByText('Không rõ')).toBeInTheDocument();
        expect(
            within(rows[1]).getByRole('switch', { name: 'Hiển thị công khai: Phở gánh Hàng Chiếu' }),
        ).toHaveAttribute('aria-checked', 'false');
        expect(screen.getByText('Hiển thị 1–2 trong 2 quán')).toBeInTheDocument();
    });

    it('shows the empty message when there are no restaurants', async () => {
        vi.mocked(admin.getAdminRestaurants).mockResolvedValue(page([], { total: 0, limit: 20 }));
        render(await renderPage());

        expect(screen.getByText('Chưa có quán nào.')).toBeInTheDocument();
    });

    it('offers a way back when the page is past the end', async () => {
        vi.mocked(admin.getAdminRestaurants).mockResolvedValue(page([], { total: 2, page: 5, limit: 20 }));
        render(await renderPage({ page: '5' }));

        expect(screen.getByText(/Trang này không còn quán/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute('href', '/admin/quan-an');
    });

    it('redirects to sign-in with the current page when the session expired', async () => {
        vi.mocked(admin.getAdminRestaurants).mockResolvedValue(null);

        await expect(renderPage({ page: '2' })).rejects.toThrow(
            `NEXT_REDIRECT /admin/dang-nhap?next=${encodeURIComponent('/admin/quan-an?page=2')}`,
        );
    });

    it('redirects when only the district list is unauthorized', async () => {
        vi.mocked(admin.getAdminDistricts).mockResolvedValue(null);

        await expect(renderPage()).rejects.toThrow('NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Fquan-an');
    });
});

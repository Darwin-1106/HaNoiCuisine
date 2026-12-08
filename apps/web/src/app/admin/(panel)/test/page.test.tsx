// Dashboard tests: stat numbers come from real list totals, latest reviews and quick links render, expiry redirects
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminReviewListItem } from '@/lib/api/admin-types';
import * as admin from '@/lib/api/admin';
import { page } from '@/test/fixtures';
import AdminDashboardPage, { dynamic, metadata } from '../page';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return {
        adminSignInPath: actual.adminSignInPath,
        orSignIn: actual.orSignIn,
        getAdminRestaurants: vi.fn(),
        getAdminDishes: vi.fn(),
        getAdminRecipes: vi.fn(),
        getAdminArticles: vi.fn(),
        getAdminItineraries: vi.fn(),
        getAdminReviews: vi.fn(),
    };
});

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
    useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const reviewFixture: AdminReviewListItem = {
    id: 41,
    rating: 5,
    comment: 'Nước dùng trong, ngọt xương.',
    createdAt: '2026-11-14T03:00:00.000Z',
    restaurant: { id: 1, name: 'Phở Thìn Lò Đúc', slug: 'pho-thin-lo-duc' },
    user: { name: 'Lan Minh' },
};

function totals(total: number) {
    return page([], { total, limit: 1 });
}

beforeEach(() => {
    vi.mocked(admin.getAdminRestaurants).mockResolvedValue(totals(6));
    vi.mocked(admin.getAdminDishes).mockResolvedValue(totals(11));
    vi.mocked(admin.getAdminRecipes).mockResolvedValue(totals(4));
    vi.mocked(admin.getAdminArticles).mockResolvedValue(totals(1234));
    vi.mocked(admin.getAdminItineraries).mockResolvedValue(totals(3));
    vi.mocked(admin.getAdminReviews).mockResolvedValue(
        page([reviewFixture, { ...reviewFixture, id: 40, comment: null, user: { name: 'Trần Khoa' } }], {
            total: 27,
            limit: 5,
        }),
    );
});

describe('AdminDashboardPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Tổng quan – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('asks each list for one item only and the reviews list for the latest five', async () => {
        await AdminDashboardPage();

        expect(admin.getAdminRestaurants).toHaveBeenCalledWith({ limit: 1 });
        expect(admin.getAdminDishes).toHaveBeenCalledWith({ limit: 1 });
        expect(admin.getAdminRecipes).toHaveBeenCalledWith({ limit: 1 });
        expect(admin.getAdminArticles).toHaveBeenCalledWith({ limit: 1 });
        expect(admin.getAdminItineraries).toHaveBeenCalledWith({ limit: 1 });
        expect(admin.getAdminReviews).toHaveBeenCalledWith({ limit: 5 });
    });

    it('shows each total in its stat card, linking to the area', async () => {
        render(await AdminDashboardPage());

        const stats = within(screen.getByRole('region', { name: 'Số lượng nội dung' }));
        const expected: Array<[string, string, string]> = [
            ['Quán ăn', '6', '/admin/quan-an'],
            ['Món ăn', '11', '/admin/mon-an'],
            ['Công thức', '4', '/admin/cong-thuc'],
            ['Bài viết', '1.234', '/admin/bai-viet'],
            ['Lộ trình', '3', '/admin/lo-trinh'],
            ['Đánh giá', '27', '/admin/danh-gia'],
        ];
        for (const [label, value, href] of expected) {
            const link = stats.getByRole('link', { name: new RegExp(`^${label}`) });
            expect(link).toHaveAttribute('href', href);
            expect(link).toHaveTextContent(`${label}${value}`);
        }
        expect(stats.getAllByRole('link')).toHaveLength(6);
    });

    it('lists the latest reviews with author, restaurant, rating and a delete button', async () => {
        render(await AdminDashboardPage());

        const table = screen.getByRole('table', { name: 'Năm đánh giá mới nhất' });
        const rows = within(table).getAllByRole('row').slice(1);
        expect(rows).toHaveLength(2);
        expect(within(rows[0]).getByText('Lan Minh')).toBeInTheDocument();
        expect(within(rows[0]).getByText('Phở Thìn Lò Đúc')).toBeInTheDocument();
        expect(within(rows[0]).getByRole('img', { name: '5 trên 5 sao' })).toBeInTheDocument();
        expect(within(rows[0]).getByText('Nước dùng trong, ngọt xương.')).toBeInTheDocument();
        expect(
            within(rows[0]).getByRole('button', { name: 'Xoá đánh giá của Lan Minh cho Phở Thìn Lò Đúc' }),
        ).toBeInTheDocument();
        expect(within(rows[1]).getByText('Không có nội dung')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Xem tất cả' })).toHaveAttribute('href', '/admin/danh-gia');
    });

    it('shows an empty row when there are no reviews', async () => {
        vi.mocked(admin.getAdminReviews).mockResolvedValue(page([], { total: 0, limit: 5 }));

        render(await AdminDashboardPage());

        expect(screen.getByText('Chưa có đánh giá nào.')).toBeInTheDocument();
    });

    it('links the quick actions to the create pages', async () => {
        render(await AdminDashboardPage());

        const actions = within(screen.getByRole('region', { name: 'Thao tác nhanh' }));
        expect(actions.getByRole('link', { name: 'Thêm quán ăn' })).toHaveAttribute('href', '/admin/quan-an/moi');
        expect(actions.getByRole('link', { name: 'Thêm món ăn' })).toHaveAttribute('href', '/admin/mon-an/moi');
        expect(actions.getByRole('link', { name: 'Viết bài cẩm nang' })).toHaveAttribute('href', '/admin/bai-viet/moi');
        expect(actions.getByRole('link', { name: 'Thêm công thức' })).toHaveAttribute('href', '/admin/cong-thuc/moi');
        expect(actions.getByRole('link', { name: 'Tạo lộ trình' })).toHaveAttribute('href', '/admin/lo-trinh/moi');
    });

    it('redirects to sign-in when the session expired', async () => {
        vi.mocked(admin.getAdminDishes).mockResolvedValue(null);

        await expect(AdminDashboardPage()).rejects.toThrow('NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin');
    });
});

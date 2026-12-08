// Edit-dish page tests: id validation, sign-in redirects, prefilled form, season and tag sections, usage counts
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminDishDetail, AdminSeasonListItem, AdminTagListItem } from '@/lib/api/admin-types';
import * as admin from '@/lib/api/admin';
import { page, phoBoDetail } from '@/test/fixtures';
import AdminEditDishPage, { dynamic, metadata } from '../page';
import { getFreshPublicDish } from '../public-dish';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return {
        adminSignInPath: actual.adminSignInPath,
        orSignIn: actual.orSignIn,
        parseAdminId: actual.parseAdminId,
        getAdminDish: vi.fn(),
        getAdminSeasons: vi.fn(),
        getAdminTags: vi.fn(),
    };
});

vi.mock('../public-dish', () => ({ getFreshPublicDish: vi.fn() }));

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
    notFound: () => {
        throw new Error('NEXT_NOT_FOUND');
    },
    useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const chaCa: AdminDishDetail = {
    id: 3,
    name: 'Chả cá',
    slug: 'cha-ca',
    description: 'Cá lăng nướng than, đảo thì là.',
    originStory: null,
    image: null,
    seasons: [{ bestMonths: 'Tháng 9 – 11', season: { id: 3, name: 'Thu', slug: 'thu' } }],
    restaurantCount: 2,
};

const seasons: AdminSeasonListItem[] = [
    { id: 1, name: 'Xuân', slug: 'xuan', dishCount: 1 },
    { id: 3, name: 'Thu', slug: 'thu', dishCount: 2 },
];

const tags: AdminTagListItem[] = [
    { id: 2, name: 'Đặc sản', slug: 'dac-san', dishCount: 2, restaurantCount: 1 },
    { id: 7, name: 'Món nướng', slug: 'mon-nuong', dishCount: 0, restaurantCount: 0 },
];

const publicChaCa = {
    ...phoBoDetail,
    id: 3,
    name: 'Chả cá',
    slug: 'cha-ca',
    tags: [{ tag: { name: 'Đặc sản', slug: 'dac-san' } }],
    recipes: [],
};

function renderPage(id = '3', searchParams: Record<string, string> = {}) {
    return AdminEditDishPage({ params: Promise.resolve({ id }), searchParams: Promise.resolve(searchParams) });
}

beforeEach(() => {
    vi.mocked(admin.getAdminDish).mockResolvedValue(chaCa);
    vi.mocked(admin.getAdminSeasons).mockResolvedValue(seasons);
    vi.mocked(admin.getAdminTags).mockResolvedValue(page(tags, { limit: 50 }));
    vi.mocked(getFreshPublicDish).mockResolvedValue(publicChaCa);
});

describe('AdminEditDishPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Sửa món – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('returns not found for invalid ids without calling the API', async () => {
        for (const bad of ['0', '01', 'abc', '-3', '2147483648']) {
            await expect(renderPage(bad)).rejects.toThrow('NEXT_NOT_FOUND');
        }
        expect(admin.getAdminDish).not.toHaveBeenCalled();
    });

    it('redirects to sign-in with the edit path when the session expired', async () => {
        vi.mocked(admin.getAdminDish).mockResolvedValue(null);

        await expect(renderPage()).rejects.toThrow(
            `NEXT_REDIRECT /admin/dang-nhap?next=${encodeURIComponent('/admin/mon-an/3')}`,
        );
    });

    it('redirects to sign-in when the session expires while loading seasons', async () => {
        vi.mocked(admin.getAdminSeasons).mockResolvedValue(null);

        await expect(renderPage()).rejects.toThrow('NEXT_REDIRECT /admin/dang-nhap');
    });

    it('loads the dish by id, every tag page by 50 and the public detail by slug', async () => {
        await renderPage();

        expect(admin.getAdminDish).toHaveBeenCalledWith(3);
        expect(admin.getAdminTags).toHaveBeenCalledWith({ page: 1, limit: 50 });
        expect(admin.getAdminTags).toHaveBeenCalledTimes(1);
        expect(getFreshPublicDish).toHaveBeenCalledWith('cha-ca');
    });

    it('reads the next tag page while more tags remain', async () => {
        const many = Array.from({ length: 50 }, (_, index) => ({
            id: index + 10,
            name: `Tag ${index}`,
            slug: `tag-${index}`,
            dishCount: 0,
            restaurantCount: 0,
        }));
        vi.mocked(admin.getAdminTags)
            .mockResolvedValueOnce(page(many, { total: 52, limit: 50 }))
            .mockResolvedValueOnce(page(tags, { total: 52, page: 2, limit: 50 }));

        render(await renderPage());

        expect(admin.getAdminTags).toHaveBeenLastCalledWith({ page: 2, limit: 50 });
        expect(admin.getAdminTags).toHaveBeenCalledTimes(2);
        expect(screen.getByRole('list', { name: 'Tag đang gắn' })).toHaveTextContent('Đặc sản');
    });

    it('renders the prefilled form, season switches, linked tags and usage counts', async () => {
        render(await renderPage());

        expect(screen.getByRole('heading', { level: 1, name: 'Sửa món: Chả cá' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Xem trang món' })).toHaveAttribute('href', '/mon-an/cha-ca');
        expect(screen.getByRole('textbox', { name: /Tên món/ })).toHaveValue('Chả cá');
        expect(screen.getByRole('textbox', { name: /Slug/ })).toHaveValue('cha-ca');
        expect(screen.getByRole('switch', { name: 'Thu' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByRole('switch', { name: 'Xuân' })).toHaveAttribute('aria-checked', 'false');
        expect(screen.getByRole('textbox', { name: 'Tháng ngon nhất mùa Thu' })).toHaveValue('Tháng 9 – 11');

        const linked = screen.getByRole('list', { name: 'Tag đang gắn' });
        expect(within(linked).getAllByRole('listitem')).toHaveLength(1);
        expect(within(linked).getByRole('button', { name: 'Gỡ tag Đặc sản' })).toBeInTheDocument();

        const usage = screen.getByRole('complementary', { name: 'Thông tin và thao tác' });
        expect(within(usage).getByText('Quán bán món này').nextSibling).toHaveTextContent('2');
        expect(within(usage).getByText('Công thức').nextSibling).toHaveTextContent('0');
        expect(within(usage).getByText('Mã món').nextSibling).toHaveTextContent('#3');
        expect(screen.queryByText(/Đã tạo món/)).not.toBeInTheDocument();
    });

    it('shows the created notice after creating a dish', async () => {
        render(await renderPage('3', { moi: '1' }));

        expect(
            screen.getByText('Đã tạo món. Bây giờ bạn có thể gắn mùa ngon và tag.').closest('[role="status"]'),
        ).not.toBeNull();
    });

    it('still renders when the public detail is unavailable, without the recipe count', async () => {
        vi.mocked(getFreshPublicDish).mockResolvedValue(null);

        render(await renderPage());

        expect(screen.getByText('Chưa đọc được các tag đang gắn. Bạn vẫn có thể gắn thêm tag.')).toBeInTheDocument();
        expect(screen.queryByText('Công thức')).not.toBeInTheDocument();
        expect(screen.getByRole('combobox', { name: 'Thêm tag' })).toBeInTheDocument();
    });
});

// Create and edit itinerary page tests: option loading, initial values, 404 for bad ids and sign-in redirects
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as admin from '@/lib/api/admin';
import { page } from '@/test/fixtures';
import EditPage, { dynamic as editDynamic, metadata as editMetadata } from '../[id]/page';
import { loadStopOptions } from '../load-options';
import NewPage, { dynamic as newDynamic, metadata as newMetadata } from '../moi/page';
import { dishItems, oneDayAdmin, restaurantItems } from './fixtures';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return {
        adminSignInPath: actual.adminSignInPath,
        orSignIn: actual.orSignIn,
        parseAdminId: actual.parseAdminId,
        getAdminItinerary: vi.fn(),
        getAdminRestaurants: vi.fn(),
        getAdminDishes: vi.fn(),
    };
});

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
    notFound: () => {
        throw new Error('NEXT_NOT_FOUND');
    },
    useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
    usePathname: () => '/admin/lo-trinh/1',
}));

function editPage(id: string, searchParams: Record<string, string> = {}) {
    return EditPage({ params: Promise.resolve({ id }), searchParams: Promise.resolve(searchParams) });
}

beforeEach(() => {
    vi.mocked(admin.getAdminRestaurants).mockResolvedValue(page(restaurantItems, { total: 3, limit: 50 }));
    vi.mocked(admin.getAdminDishes).mockResolvedValue(page(dishItems, { total: 3, limit: 50 }));
    vi.mocked(admin.getAdminItinerary).mockResolvedValue(oneDayAdmin);
});

describe('loadStopOptions', () => {
    it('loads every page of 50 and sorts restaurants by name, marking hidden ones', async () => {
        const fifty = Array.from({ length: 50 }, (_, index) => ({
            ...dishItems[0],
            id: index + 100,
            name: `Món ${index}`,
        }));
        vi.mocked(admin.getAdminDishes)
            .mockResolvedValueOnce(page(fifty, { total: 51, limit: 50 }))
            .mockResolvedValueOnce(page([dishItems[2]], { total: 51, page: 2, limit: 50 }));

        const options = await loadStopOptions();

        expect(admin.getAdminRestaurants).toHaveBeenCalledWith({ page: 1, limit: 50 });
        expect(admin.getAdminDishes).toHaveBeenNthCalledWith(1, { page: 1, limit: 50 });
        expect(admin.getAdminDishes).toHaveBeenNthCalledWith(2, { page: 2, limit: 50 });
        expect(options?.dishes).toHaveLength(51);
        expect(options?.restaurants).toEqual([
            { value: '4', label: 'Bánh cuốn Bà Hoành' },
            { value: '6', label: 'Phở gánh Hàng Chiếu (đang ẩn)' },
            { value: '1', label: 'Phở Thìn Lò Đúc' },
        ]);
    });

    it('returns null when the session expired', async () => {
        vi.mocked(admin.getAdminDishes).mockResolvedValue(null);
        expect(await loadStopOptions()).toBeNull();
    });
});

describe('AdminNewItineraryPage', () => {
    it('is dynamic and not indexed', () => {
        expect(newDynamic).toBe('force-dynamic');
        expect(newMetadata.title).toBe('Tạo lộ trình – Quản trị');
        expect(newMetadata.robots).toEqual({ index: false, follow: false });
    });

    it('renders an empty form with restaurant and dish choices', async () => {
        render(await NewPage());

        expect(screen.getByRole('heading', { level: 1, name: 'Tạo lộ trình' })).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Tiêu đề' })).toHaveValue('');
        expect(screen.getByText('Chưa có điểm dừng nào.', { selector: 'p.rounded-xl' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tạo lộ trình' })).toBeEnabled();
    });

    it('redirects to sign-in when the session expired', async () => {
        vi.mocked(admin.getAdminRestaurants).mockResolvedValue(null);
        await expect(NewPage()).rejects.toThrow('NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Flo-trinh%2Fmoi');
    });
});

describe('AdminEditItineraryPage', () => {
    it('is dynamic and not indexed', () => {
        expect(editDynamic).toBe('force-dynamic');
        expect(editMetadata.title).toBe('Sửa lộ trình – Quản trị');
        expect(editMetadata.robots).toEqual({ index: false, follow: false });
    });

    it('loads the itinerary by id and fills the form and stops', async () => {
        render(await editPage('1'));

        expect(admin.getAdminItinerary).toHaveBeenCalledWith(1);
        expect(screen.getByRole('heading', { level: 1, name: '1 ngày ăn gì ở Hà Nội' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Xem trang công khai/ })).toHaveAttribute(
            'href',
            '/lo-trinh/1-ngay-an-gi-o-ha-noi',
        );
        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveValue('1-ngay-an-gi-o-ha-noi');
        const first = screen.getByRole('group', { name: 'Điểm dừng 1' });
        expect(within(first).getByRole('combobox', { name: 'Buổi' })).toHaveValue('MORNING');
        expect(within(first).getByRole('textbox', { name: 'Giờ' })).toHaveValue('07:00');
        expect(within(first).getByRole('combobox', { name: 'Quán' })).toHaveValue('1');
        expect(within(first).getByRole('combobox', { name: 'Món' })).toHaveValue('1');
        const second = screen.getByRole('group', { name: 'Điểm dừng 2' });
        expect(within(second).getByRole('combobox', { name: 'Quán' })).toHaveValue('');
        expect(within(second).getByRole('combobox', { name: 'Món' })).toHaveValue('2');
        expect(screen.queryByText('Đã tạo lộ trình. Bạn có thể tiếp tục chỉnh sửa.')).not.toBeInTheDocument();
    });

    it('adds stop choices missing from the loaded options', async () => {
        vi.mocked(admin.getAdminRestaurants).mockResolvedValue(page([], { total: 0, limit: 50 }));

        render(await editPage('1'));

        const first = screen.getByRole('group', { name: 'Điểm dừng 1' });
        expect(within(first).getByRole('combobox', { name: 'Quán' })).toHaveValue('1');
        expect(within(first).getByRole('option', { name: 'Phở Thìn Lò Đúc' })).toBeInTheDocument();
    });

    it('shows the created notice after a redirect from the create page', async () => {
        render(await editPage('1', { 'da-tao': '1' }));
        expect(
            screen.getByText('Đã tạo lộ trình. Bạn có thể tiếp tục chỉnh sửa.').closest('[role="status"]'),
        ).not.toBeNull();
    });

    it('calls notFound for malformed ids without hitting the API', async () => {
        for (const bad of ['0', '01', 'abc', '-1', '2147483648']) {
            await expect(editPage(bad)).rejects.toThrow('NEXT_NOT_FOUND');
        }
        expect(admin.getAdminItinerary).not.toHaveBeenCalled();
    });

    it('redirects to sign-in with the edit path when the session expired', async () => {
        vi.mocked(admin.getAdminItinerary).mockResolvedValue(null);
        await expect(editPage('1')).rejects.toThrow('NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Flo-trinh%2F1');
    });
});

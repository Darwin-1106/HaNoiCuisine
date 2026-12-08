// Create and edit restaurant page tests: readers called, values prefilled, created notice, 404 for bad ids, sign-in redirects
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as admin from '@/lib/api/admin';
import { page } from '@/test/fixtures';
import EditPage, { dynamic as editDynamic, metadata as editMetadata } from '../[id]/page';
import NewPage, { dynamic as newDynamic, metadata as newMetadata } from '../moi/page';
import { dishItems, districts, phoThin, tagItems } from './fixtures';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return {
        adminSignInPath: actual.adminSignInPath,
        orSignIn: actual.orSignIn,
        parseAdminId: actual.parseAdminId,
        getAdminRestaurant: vi.fn(),
        getAdminDistricts: vi.fn(),
        getAdminDishes: vi.fn(),
        getAdminTags: vi.fn(),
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
    usePathname: () => '/admin/quan-an/1',
}));

function editPage(id: string, searchParams: Record<string, string> = {}) {
    return EditPage({ params: Promise.resolve({ id }), searchParams: Promise.resolve(searchParams) });
}

beforeEach(() => {
    vi.mocked(admin.getAdminRestaurant).mockResolvedValue(phoThin);
    vi.mocked(admin.getAdminDistricts).mockResolvedValue(districts);
    vi.mocked(admin.getAdminDishes).mockResolvedValue(page(dishItems, { total: 2, limit: 20 }));
    vi.mocked(admin.getAdminTags).mockResolvedValue(page(tagItems, { total: 2, limit: 20 }));
});

describe('AdminNewRestaurantPage', () => {
    it('is dynamic and not indexed', () => {
        expect(newDynamic).toBe('force-dynamic');
        expect(newMetadata.title).toBe('Thêm quán – Quản trị');
        expect(newMetadata.robots).toEqual({ index: false, follow: false });
    });

    it('renders an empty form with the district options', async () => {
        render(await NewPage());

        expect(screen.getByRole('heading', { level: 1, name: 'Thêm quán' })).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: /Tên quán/ })).toHaveValue('');
        const select = screen.getByRole('combobox', { name: /Quận/ });
        expect(
            within(select)
                .getAllByRole('option')
                .map((option) => option.textContent),
        ).toEqual(['Chọn quận', 'Ba Đình', 'Hai Bà Trưng', 'Hoàn Kiếm']);
        expect(screen.getByRole('button', { name: 'Tạo quán' })).toBeEnabled();
        expect(screen.queryByRole('switch')).not.toBeInTheDocument();
        expect(screen.getByText(/Quán mới được tạo ở trạng thái ẩn/)).toBeInTheDocument();
    });

    it('redirects to sign-in when the session expired', async () => {
        vi.mocked(admin.getAdminDistricts).mockResolvedValue(null);

        await expect(NewPage()).rejects.toThrow('NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Fquan-an%2Fmoi');
    });
});

describe('AdminEditRestaurantPage', () => {
    it('is dynamic and not indexed', () => {
        expect(editDynamic).toBe('force-dynamic');
        expect(editMetadata.title).toBe('Sửa quán – Quản trị');
        expect(editMetadata.robots).toEqual({ index: false, follow: false });
    });

    it('loads the restaurant and picker data with the expected arguments', async () => {
        await editPage('1');

        expect(admin.getAdminRestaurant).toHaveBeenCalledWith(1);
        expect(admin.getAdminDishes).toHaveBeenCalledWith({ limit: 20 });
        expect(admin.getAdminTags).toHaveBeenCalledWith({ limit: 20 });
        expect(admin.getAdminDistricts).toHaveBeenCalledTimes(1);
    });

    it('prefills every editable field and shows the side panels', async () => {
        render(await editPage('1'));

        expect(screen.getByRole('heading', { level: 1, name: 'Sửa quán: Phở Thìn Lò Đúc' })).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: /Tên quán/ })).toHaveValue('Phở Thìn Lò Đúc');
        expect(screen.getByRole('textbox', { name: /Slug/ })).toHaveValue('pho-thin-lo-duc');
        expect(screen.getByRole('combobox', { name: /Quận/ })).toHaveValue('2');
        expect(screen.getByRole('textbox', { name: /Địa chỉ/ })).toHaveValue('13 Lò Đúc');
        expect(screen.getByRole('textbox', { name: /Giá thấp nhất/ })).toHaveValue('50000');
        expect(screen.getByRole('textbox', { name: /Giá cao nhất/ })).toHaveValue('80000');
        expect(screen.getByRole('textbox', { name: /Giờ mở cửa/ })).toHaveValue('06:00 - 21:00');
        expect(screen.getByRole('textbox', { name: /Điện thoại/ })).toHaveValue('');
        expect(screen.getByRole('textbox', { name: /Mô tả quán/ })).toHaveValue('Quán nổi tiếng với món Phở bò.');

        expect(screen.getByRole('switch', { name: 'Hiển thị công khai' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByText('#1')).toBeInTheDocument();
        expect(within(screen.getByRole('list', { name: 'Món đã gắn' })).getAllByRole('listitem')).toHaveLength(2);
        expect(screen.getByRole('button', { name: 'Gắn hoặc gỡ thẻ' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeEnabled();
        expect(screen.queryByText(/Đã tạo quán/)).not.toBeInTheDocument();
    });

    it('shows the created notice after a redirect from the create page', async () => {
        render(await editPage('1', { moi: '1' }));

        expect(screen.getByText(/Đã tạo quán\. Quán đang ẩn/)).toBeInTheDocument();
    });

    it('calls notFound for malformed ids without hitting the API', async () => {
        for (const bad of ['abc', '0', '01', '-1', '1.5', '2147483648']) {
            await expect(editPage(bad)).rejects.toThrow('NEXT_NOT_FOUND');
        }
        expect(admin.getAdminRestaurant).not.toHaveBeenCalled();
    });

    it('redirects to sign-in with the edit path when the session expired', async () => {
        vi.mocked(admin.getAdminRestaurant).mockResolvedValue(null);

        await expect(editPage('1')).rejects.toThrow('NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Fquan-an%2F1');
    });
});

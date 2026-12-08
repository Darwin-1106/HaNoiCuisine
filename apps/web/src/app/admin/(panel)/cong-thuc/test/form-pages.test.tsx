// Create and edit recipe page tests: dish picker loading, initial values, 404 for bad ids and sign-in redirects
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminDishListItem, AdminRecipeDetail } from '@/lib/api/admin-types';
import * as admin from '@/lib/api/admin';
import { page } from '@/test/fixtures';
import EditPage, { dynamic as editDynamic, metadata as editMetadata } from '../[id]/page';
import { getDishOptions, withCurrentDish } from '../dish-options';
import NewPage, { dynamic as newDynamic, metadata as newMetadata } from '../moi/page';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return {
        adminSignInPath: actual.adminSignInPath,
        orSignIn: actual.orSignIn,
        parseAdminId: actual.parseAdminId,
        getAdminRecipe: vi.fn(),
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
}));

const dishes: AdminDishListItem[] = [
    { id: 2, name: 'Bún chả', slug: 'bun-cha', image: null },
    { id: 1, name: 'Phở bò', slug: 'pho-bo', image: null },
];

const phoBo: AdminRecipeDetail = {
    id: 1,
    title: 'Cách nấu phở bò Hà Nội',
    slug: 'cach-nau-pho-bo',
    servings: 4,
    cookMinutes: 240,
    difficulty: 'HARD',
    image: null,
    dish: { id: 1, name: 'Phở bò', slug: 'pho-bo' },
    steps: ['Chần xương bò.', { text: 'Nướng gừng.' }],
    ingredients: [{ id: 11, name: 'Xương bò', quantity: '1', unit: 'kg' }],
};

function editPage(id: string, searchParams: Record<string, string> = {}) {
    return EditPage({ params: Promise.resolve({ id }), searchParams: Promise.resolve(searchParams) });
}

beforeEach(() => {
    vi.mocked(admin.getAdminDishes).mockResolvedValue(page(dishes, { total: 2, limit: 50 }));
    vi.mocked(admin.getAdminRecipe).mockResolvedValue(phoBo);
});

describe('getDishOptions', () => {
    it('loads every page of 50 dishes', async () => {
        const fifty = Array.from({ length: 50 }, (_, index) => ({
            ...dishes[0],
            id: index + 100,
            name: `Món ${index}`,
        }));
        vi.mocked(admin.getAdminDishes)
            .mockResolvedValueOnce(page(fifty, { total: 51, limit: 50 }))
            .mockResolvedValueOnce(page([dishes[1]], { total: 51, page: 2, limit: 50 }));

        const options = await getDishOptions();

        expect(admin.getAdminDishes).toHaveBeenNthCalledWith(1, { page: 1, limit: 50 });
        expect(admin.getAdminDishes).toHaveBeenNthCalledWith(2, { page: 2, limit: 50 });
        expect(admin.getAdminDishes).toHaveBeenCalledTimes(2);
        expect(options).toHaveLength(51);
        expect(options?.[50]).toEqual({ id: 1, name: 'Phở bò' });
    });

    it('returns null when the session expired', async () => {
        vi.mocked(admin.getAdminDishes).mockResolvedValue(null);

        expect(await getDishOptions()).toBeNull();
    });

    it('adds the current dish only when it is missing', () => {
        const options = [{ id: 2, name: 'Bún chả' }];
        expect(withCurrentDish(options, { id: 2, name: 'Bún chả' })).toBe(options);
        expect(withCurrentDish(options, { id: 9, name: 'Chả cá' })).toEqual([
            { id: 9, name: 'Chả cá' },
            { id: 2, name: 'Bún chả' },
        ]);
    });
});

describe('NewPage', () => {
    it('is dynamic and not indexed', () => {
        expect(newDynamic).toBe('force-dynamic');
        expect(newMetadata.title).toBe('Thêm công thức – Quản trị');
        expect(newMetadata.robots).toEqual({ index: false, follow: false });
    });

    it('renders the empty form with the dish picker', async () => {
        render(await NewPage());

        expect(screen.getByRole('heading', { level: 1, name: 'Thêm công thức' })).toBeInTheDocument();
        expect(screen.getByRole('form', { name: 'Thêm công thức' })).toBeInTheDocument();
        const select = screen.getByRole('combobox', { name: 'Món ăn' });
        expect(select).toHaveValue('');
        expect(screen.getByRole('option', { name: 'Bún chả' })).toHaveValue('2');
        expect(screen.getByRole('button', { name: 'Tạo công thức' })).toBeEnabled();
    });

    it('asks for a dish first when none exists', async () => {
        vi.mocked(admin.getAdminDishes).mockResolvedValue(page([], { total: 0, limit: 50 }));

        render(await NewPage());

        expect(screen.queryByRole('form')).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Thêm món ăn' })).toHaveAttribute('href', '/admin/mon-an/moi');
    });

    it('redirects to sign-in when the session expired', async () => {
        vi.mocked(admin.getAdminDishes).mockResolvedValue(null);

        await expect(NewPage()).rejects.toThrow(
            `NEXT_REDIRECT /admin/dang-nhap?next=${encodeURIComponent('/admin/cong-thuc/moi')}`,
        );
    });
});

describe('EditPage', () => {
    it('is dynamic and not indexed', () => {
        expect(editDynamic).toBe('force-dynamic');
        expect(editMetadata.title).toBe('Sửa công thức – Quản trị');
        expect(editMetadata.robots).toEqual({ index: false, follow: false });
    });

    it('loads the recipe by id and fills the form, including legacy object steps', async () => {
        render(await editPage('1'));

        expect(admin.getAdminRecipe).toHaveBeenCalledWith(1);
        expect(
            screen.getByRole('heading', { level: 1, name: 'Sửa công thức: Cách nấu phở bò Hà Nội' }),
        ).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Tiêu đề' })).toHaveValue('Cách nấu phở bò Hà Nội');
        expect(screen.getByRole('combobox', { name: 'Món ăn' })).toHaveValue('1');
        expect(screen.getByRole('textbox', { name: 'Khẩu phần (người)' })).toHaveValue('4');
        expect(screen.getByRole('radio', { name: 'Khó' })).toBeChecked();
        expect(screen.getByRole('textbox', { name: 'Tên nguyên liệu' })).toHaveValue('Xương bò');
        expect(screen.getByRole('textbox', { name: 'Bước 2' })).toHaveValue('Nướng gừng.');
        expect(screen.queryByText('Đã tạo công thức. Bạn có thể tiếp tục chỉnh sửa.')).not.toBeInTheDocument();
    });

    it('shows the created notice after a redirect from the create page', async () => {
        render(await editPage('1', { 'da-tao': '1' }));

        expect(screen.getByRole('status')).toHaveTextContent('Đã tạo công thức. Bạn có thể tiếp tục chỉnh sửa.');
    });

    it('adds the recipe dish to the picker when the dish list does not include it', async () => {
        vi.mocked(admin.getAdminDishes).mockResolvedValue(page([dishes[0]], { total: 1, limit: 50 }));

        render(await editPage('1'));

        expect(screen.getByRole('option', { name: 'Phở bò' })).toHaveValue('1');
        expect(screen.getByRole('combobox', { name: 'Món ăn' })).toHaveValue('1');
    });

    it('returns 404 for malformed ids without calling the API', async () => {
        for (const bad of ['0', '01', 'abc', '-1', '1.5', '2147483648']) {
            await expect(editPage(bad)).rejects.toThrow('NEXT_NOT_FOUND');
        }
        expect(admin.getAdminRecipe).not.toHaveBeenCalled();
    });

    it('redirects to sign-in with the edit path when the session expired', async () => {
        vi.mocked(admin.getAdminRecipe).mockResolvedValue(null);

        await expect(editPage('7')).rejects.toThrow(
            `NEXT_REDIRECT /admin/dang-nhap?next=${encodeURIComponent('/admin/cong-thuc/7')}`,
        );
    });
});

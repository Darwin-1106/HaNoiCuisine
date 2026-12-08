// Recipe form tests: labels, slug auto-fill, row editors, validation, strict POST body, PATCH diffs and API errors
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminRecipeDetail } from '@/lib/api/admin-types';
import { RecipeForm } from '../recipe-form';

const push = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push, refresh }),
}));

const fetchMock = vi.fn();

function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const dishes = [
    { id: 2, name: 'Bún chả' },
    { id: 1, name: 'Phở bò' },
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
    steps: ['Chần xương bò.', 'Nướng gừng và hành tây.'],
    ingredients: [
        { id: 11, name: 'Xương bò', quantity: '1', unit: 'kg' },
        { id: 12, name: 'Bánh phở', quantity: '500', unit: 'g' },
    ],
};

function lastRequest() {
    const [url, init] = fetchMock.mock.lastCall as [string, RequestInit];
    return { url, method: init.method, body: JSON.parse(String(init.body)), headers: new Headers(init.headers) };
}

function ingredientNames() {
    return screen
        .getAllByRole('textbox', { name: 'Tên nguyên liệu' })
        .map((input) => (input as HTMLInputElement).value);
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

describe('RecipeForm create', () => {
    it('labels every field and marks the required ones', () => {
        render(<RecipeForm dishes={dishes} />);

        expect(screen.getByRole('textbox', { name: 'Tiêu đề' })).toBeRequired();
        expect(screen.getByRole('textbox', { name: 'Slug' })).toBeRequired();
        expect(screen.getByRole('combobox', { name: 'Món ăn' })).toBeRequired();
        expect(screen.getByRole('textbox', { name: 'Khẩu phần (người)' })).toHaveValue('2');
        expect(screen.getByRole('textbox', { name: 'Thời gian nấu (phút)' })).not.toBeRequired();
        expect(screen.getByRole('group', { name: 'Độ khó' })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Trung bình' })).toBeChecked();
        expect(screen.getByText('Chưa có nguyên liệu nào.')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Bước 1' })).toBeRequired();
        expect(screen.getByRole('link', { name: 'Huỷ' })).toHaveAttribute('href', '/admin/cong-thuc');
        expect(screen.queryByRole('link', { name: 'Xem trang công khai' })).not.toBeInTheDocument();
    });

    it('fills the slug from the title until the slug is edited by hand', async () => {
        const user = userEvent.setup();
        render(<RecipeForm dishes={dishes} />);
        const title = screen.getByRole('textbox', { name: 'Tiêu đề' });
        const slug = screen.getByRole('textbox', { name: 'Slug' });

        await user.type(title, 'Bún đậu mắm tôm');
        expect(slug).toHaveValue('bun-dau-mam-tom');

        await user.clear(slug);
        await user.type(slug, 'bun-dau');
        await user.type(title, ' Hàng Khay');
        expect(slug).toHaveValue('bun-dau');
    });

    it('blocks submit with Vietnamese messages and focuses the first invalid field', async () => {
        const user = userEvent.setup();
        render(<RecipeForm dishes={dishes} />);

        await user.click(screen.getByRole('button', { name: 'Tạo công thức' }));

        const title = screen.getByRole('textbox', { name: 'Tiêu đề' });
        expect(title).toHaveFocus();
        expect(title).toHaveAccessibleDescription('Nhập tiêu đề.');
        expect(screen.getByRole('combobox', { name: 'Món ăn' })).toHaveAccessibleDescription('Chọn món ăn.');
        expect(screen.getByRole('textbox', { name: 'Bước 1' })).toHaveAccessibleDescription(
            'Nhập nội dung bước hoặc xoá bước này.',
        );
        expect(screen.getByRole('alert')).toHaveTextContent('Chưa lưu: còn 4 ô cần sửa.');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('adds, reorders and removes ingredient and step rows with the keyboard-friendly buttons', async () => {
        const user = userEvent.setup();
        render(<RecipeForm dishes={dishes} />);

        await user.click(screen.getByRole('button', { name: 'Thêm nguyên liệu' }));
        expect(screen.getByRole('textbox', { name: 'Tên nguyên liệu' })).toHaveFocus();
        await user.keyboard('Gừng');
        await user.click(screen.getByRole('button', { name: 'Thêm nguyên liệu' }));
        await user.keyboard('Quế');
        expect(ingredientNames()).toEqual(['Gừng', 'Quế']);
        expect(screen.getByRole('button', { name: 'Chuyển nguyên liệu 1 lên' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Chuyển nguyên liệu 2 xuống' })).toBeDisabled();

        await user.click(screen.getByRole('button', { name: 'Chuyển nguyên liệu 2 lên' }));
        expect(ingredientNames()).toEqual(['Quế', 'Gừng']);
        expect(screen.getByRole('button', { name: 'Chuyển nguyên liệu 1 xuống' })).toHaveFocus();

        await user.click(screen.getByRole('button', { name: 'Xoá nguyên liệu 1' }));
        expect(ingredientNames()).toEqual(['Gừng']);
        expect(screen.getByRole('textbox', { name: 'Tên nguyên liệu' })).toHaveFocus();

        await user.click(screen.getByRole('button', { name: 'Thêm bước' }));
        expect(screen.getByRole('textbox', { name: 'Bước 2' })).toHaveFocus();
        await user.keyboard('Bước sau');
        await user.click(screen.getByRole('button', { name: 'Chuyển bước 2 lên' }));
        expect(screen.getByRole('textbox', { name: 'Bước 1' })).toHaveValue('Bước sau');
        await user.click(screen.getByRole('button', { name: 'Xoá bước 1' }));
        expect(screen.getAllByRole('textbox', { name: /^Bước/ })).toHaveLength(1);
        expect(screen.getByText('1 bước')).toBeInTheDocument();
        expect(screen.getByText('1 dòng')).toBeInTheDocument();
    });

    it('POSTs exactly the strict body and opens the edit page', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(201, { recipe: { ...phoBo, id: 9 } }));
        render(<RecipeForm dishes={dishes} />);

        await user.type(screen.getByRole('textbox', { name: 'Tiêu đề' }), '  Bún chả Hà Nội ');
        await user.selectOptions(screen.getByRole('combobox', { name: 'Món ăn' }), 'Bún chả');
        const servings = screen.getByRole('textbox', { name: 'Khẩu phần (người)' });
        await user.clear(servings);
        await user.type(servings, '4');
        await user.type(screen.getByRole('textbox', { name: 'Thời gian nấu (phút)' }), '50');
        await user.click(screen.getByRole('radio', { name: 'Dễ' }));
        await user.click(screen.getByRole('button', { name: 'Thêm nguyên liệu' }));
        await user.keyboard('Thịt ba chỉ');
        await user.type(screen.getByRole('textbox', { name: 'Số lượng' }), '500');
        await user.type(screen.getByRole('textbox', { name: 'Đơn vị' }), ' g ');
        await user.click(screen.getByRole('button', { name: 'Thêm nguyên liệu' }));
        await user.keyboard('Rau sống');
        await user.type(screen.getByRole('textbox', { name: 'Bước 1' }), ' Ướp thịt. ');

        await user.click(screen.getByRole('button', { name: 'Tạo công thức' }));

        await waitFor(() => expect(push).toHaveBeenCalledWith('/admin/cong-thuc/9?da-tao=1'));
        const request = lastRequest();
        expect(request.url).toBe('/api/v1/admin/recipes');
        expect(request.method).toBe('POST');
        expect(request.headers.get('X-CSRF-Protection')).toBe('1');
        expect(request.body).toEqual({
            dishId: 2,
            title: 'Bún chả Hà Nội',
            slug: 'bun-cha-ha-noi',
            servings: 4,
            cookMinutes: 50,
            difficulty: 'EASY',
            steps: ['Ướp thịt.'],
            ingredients: [
                { name: 'Thịt ba chỉ', quantity: '500', unit: 'g' },
                { name: 'Rau sống', quantity: null, unit: null },
            ],
        });
        expect(refresh).not.toHaveBeenCalled();
        expect(screen.getByRole('button', { name: 'Đang tạo...' })).toBeDisabled();
    });

    it('shows the slug conflict next to the slug and a missing dish next to the dish picker', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValueOnce(json(409, { error: 'Slug đã được sử dụng' }));
        render(<RecipeForm dishes={dishes} />);
        await user.type(screen.getByRole('textbox', { name: 'Tiêu đề' }), 'Phở');
        await user.selectOptions(screen.getByRole('combobox', { name: 'Món ăn' }), 'Phở bò');
        await user.type(screen.getByRole('textbox', { name: 'Bước 1' }), 'Nấu.');

        await user.click(screen.getByRole('button', { name: 'Tạo công thức' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Slug đã được sử dụng');
        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveAccessibleDescription(
            expect.stringContaining('Slug đã được sử dụng'),
        );

        fetchMock.mockResolvedValueOnce(json(400, { error: 'Món ăn không tồn tại' }));
        await user.click(screen.getByRole('button', { name: 'Tạo công thức' }));

        await waitFor(() =>
            expect(screen.getByRole('combobox', { name: 'Món ăn' })).toHaveAccessibleDescription(
                'Món ăn không tồn tại',
            ),
        );
        expect(push).not.toHaveBeenCalled();
    });

    it('maps API field errors to Vietnamese messages next to the lists', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(
            json(400, {
                error: 'Dữ liệu không hợp lệ',
                details: {
                    formErrors: [],
                    fieldErrors: { steps: ['Too big: expected string to have <=2000 characters'] },
                },
            }),
        );
        render(<RecipeForm dishes={dishes} />);
        await user.type(screen.getByRole('textbox', { name: 'Tiêu đề' }), 'Phở');
        await user.selectOptions(screen.getByRole('combobox', { name: 'Món ăn' }), 'Phở bò');
        await user.type(screen.getByRole('textbox', { name: 'Bước 1' }), 'Nấu.');

        await user.click(screen.getByRole('button', { name: 'Tạo công thức' }));

        expect(
            await screen.findByText('Các bước không hợp lệ: cần 1–100 bước, mỗi bước tối đa 2.000 ký tự.'),
        ).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('Dữ liệu không hợp lệ');
        expect(screen.queryByText(/Too big/)).not.toBeInTheDocument();
    });
});

describe('RecipeForm edit', () => {
    it('says there is nothing to save when nothing changed', async () => {
        const user = userEvent.setup();
        render(<RecipeForm dishes={dishes} recipe={phoBo} />);

        expect(screen.getByRole('link', { name: 'Xem trang công khai' })).toHaveAttribute(
            'href',
            '/cong-thuc/cach-nau-pho-bo',
        );
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(screen.getByRole('status')).toHaveTextContent('Chưa có thay đổi nào để lưu.');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('keeps the slug when the title changes and PATCHes only the changed fields', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(200, { recipe: { ...phoBo, title: 'Phở bò gia truyền', cookMinutes: null } }));
        render(<RecipeForm dishes={dishes} recipe={phoBo} />);
        const title = screen.getByRole('textbox', { name: 'Tiêu đề' });

        await user.clear(title);
        await user.type(title, 'Phở bò gia truyền');
        await user.clear(screen.getByRole('textbox', { name: 'Thời gian nấu (phút)' }));
        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveValue('cach-nau-pho-bo');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(await screen.findByText('Đã lưu thay đổi.')).toBeInTheDocument();
        const request = lastRequest();
        expect(request.url).toBe('/api/v1/admin/recipes/1');
        expect(request.method).toBe('PATCH');
        expect(request.body).toEqual({ title: 'Phở bò gia truyền', cookMinutes: null });
        expect(refresh).toHaveBeenCalled();

        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
        expect(screen.getByRole('status')).toHaveTextContent('Chưa có thay đổi nào để lưu.');
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('replaces the whole ingredient list when rows are reordered', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(200, { recipe: phoBo }));
        render(<RecipeForm dishes={dishes} recipe={phoBo} />);

        await user.click(screen.getByRole('button', { name: 'Chuyển nguyên liệu 2 lên' }));
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        await waitFor(() => expect(fetchMock).toHaveBeenCalled());
        expect(lastRequest().body).toEqual({
            ingredients: [
                { name: 'Bánh phở', quantity: '500', unit: 'g' },
                { name: 'Xương bò', quantity: '1', unit: 'kg' },
            ],
        });
    });

    it('flags an invalid number even when it would not change the body', async () => {
        const user = userEvent.setup();
        render(<RecipeForm dishes={dishes} recipe={{ ...phoBo, cookMinutes: null }} />);
        const cookMinutes = screen.getByRole('textbox', { name: 'Thời gian nấu (phút)' });

        await user.type(cookMinutes, '0');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(cookMinutes).toHaveAccessibleDescription(
            expect.stringContaining('Thời gian nấu là số nguyên từ 1 đến 10.080 phút.'),
        );
        expect(cookMinutes).toHaveFocus();
        expect(screen.getByRole('alert')).toHaveTextContent('Chưa lưu: còn 1 ô cần sửa.');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('flags a typo like 12a instead of silently clearing the cook time', async () => {
        const user = userEvent.setup();
        render(<RecipeForm dishes={dishes} recipe={phoBo} />);
        const cookMinutes = screen.getByRole('textbox', { name: 'Thời gian nấu (phút)' });

        await user.clear(cookMinutes);
        await user.type(cookMinutes, '12a');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(cookMinutes).toHaveValue('12a');
        expect(cookMinutes).toHaveAccessibleDescription(
            expect.stringContaining('Thời gian nấu là số nguyên từ 1 đến 10.080 phút.'),
        );
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('warns about legacy steps it cannot show and does not touch them unless steps are edited', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(200, { recipe: phoBo }));
        render(<RecipeForm dishes={dishes} recipe={{ ...phoBo, steps: ['Ninh xương', { text: 'Nêm nếm' }, 42] }} />);

        expect(screen.getByText(/Có 1 bước ở định dạng cũ không hiển thị được/)).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Bước 2' })).toHaveValue('Nêm nếm');

        await user.click(screen.getByRole('radio', { name: 'Trung bình' }));
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        await waitFor(() => expect(fetchMock).toHaveBeenCalled());
        expect(lastRequest().body).toEqual({ difficulty: 'MEDIUM' });
    });

    it('shows the session message when the API answers 401', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(401, { error: 'Bạn chưa đăng nhập' }));
        render(<RecipeForm dishes={dishes} recipe={phoBo} />);

        await user.click(screen.getByRole('radio', { name: 'Dễ' }));
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        const alert = await screen.findByRole('alert');
        expect(within(alert).getByText('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')).toBeInTheDocument();
    });
});

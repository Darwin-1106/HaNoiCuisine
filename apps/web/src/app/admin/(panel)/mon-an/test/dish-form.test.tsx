// Dish form tests: slug auto-fill, client validation, strict POST body, PATCH with changed fields only, API errors
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminDish } from '@/lib/api/admin-types';
import { DishForm } from '../dish-form';

const push = vi.fn();
const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push, refresh }),
}));

const fetchMock = vi.fn();

function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const chaCa: AdminDish = {
    id: 3,
    name: 'Chả cá',
    slug: 'cha-ca',
    description: 'Cá lăng áp chảo với nghệ, thì là.',
    originStory: null,
    image: null,
};

function lastRequest() {
    const [url, init] = fetchMock.mock.lastCall as [string, RequestInit];
    return { url, method: init.method, body: JSON.parse(String(init.body)), headers: new Headers(init.headers) };
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

describe('DishForm create', () => {
    it('labels every field and marks the required ones', () => {
        render(<DishForm mode="create" />);

        expect(screen.getByRole('textbox', { name: 'Tên món' })).toBeRequired();
        expect(screen.getByRole('textbox', { name: 'Slug' })).toBeRequired();
        expect(screen.getByRole('textbox', { name: 'Mô tả ngắn' })).not.toBeRequired();
        expect(screen.getByRole('textbox', { name: 'Câu chuyện món ăn' })).not.toBeRequired();
        expect(screen.getByRole('link', { name: 'Huỷ' })).toHaveAttribute('href', '/admin/mon-an');
    });

    it('fills the slug from the name until the slug is edited by hand', async () => {
        const user = userEvent.setup();
        render(<DishForm mode="create" />);
        const name = screen.getByRole('textbox', { name: 'Tên món' });
        const slug = screen.getByRole('textbox', { name: 'Slug' });

        await user.type(name, 'Bún đậu mắm tôm');
        expect(slug).toHaveValue('bun-dau-mam-tom');

        await user.clear(slug);
        await user.type(slug, 'bun-dau');
        await user.type(name, ' Hàng Khay');
        expect(slug).toHaveValue('bun-dau');
    });

    it('blocks submit with Vietnamese messages and focuses the first invalid field', async () => {
        const user = userEvent.setup();
        render(<DishForm mode="create" />);

        await user.click(screen.getByRole('button', { name: 'Tạo món' }));

        const name = screen.getByRole('textbox', { name: 'Tên món' });
        expect(name).toHaveFocus();
        expect(name).toHaveAccessibleDescription('Nhập tên món.');
        expect(name).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveAccessibleDescription(
            expect.stringContaining('Nhập slug.'),
        );
        expect(screen.getByRole('alert')).toHaveTextContent('Vui lòng kiểm tra các trường được đánh dấu.');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('rejects an invalid slug before calling the API', async () => {
        const user = userEvent.setup();
        render(<DishForm mode="create" />);

        await user.type(screen.getByRole('textbox', { name: 'Tên món' }), 'Phở');
        const slug = screen.getByRole('textbox', { name: 'Slug' });
        await user.clear(slug);
        await user.type(slug, 'Phở-Bò');
        await user.click(screen.getByRole('button', { name: 'Tạo món' }));

        expect(slug).toHaveFocus();
        expect(slug).toHaveAccessibleDescription(
            expect.stringContaining('Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang.'),
        );
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('posts only accepted fields, trimmed, omitting empty optional ones, then opens the new dish', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(201, { dish: { ...chaCa, id: 12, name: 'Bún ốc', slug: 'bun-oc' } }));
        render(<DishForm mode="create" />);

        await user.type(screen.getByRole('textbox', { name: 'Tên món' }), '  Bún ốc  ');
        await user.type(screen.getByRole('textbox', { name: 'Mô tả ngắn' }), '   ');
        await user.type(screen.getByRole('textbox', { name: 'Câu chuyện món ăn' }), ' Món quà sáng. ');
        await user.click(screen.getByRole('button', { name: 'Tạo món' }));

        await waitFor(() => expect(push).toHaveBeenCalledWith('/admin/mon-an/12?moi=1'));
        const request = lastRequest();
        expect(request.url).toBe('/api/v1/admin/dishes');
        expect(request.method).toBe('POST');
        expect(request.headers.get('X-CSRF-Protection')).toBe('1');
        expect(request.body).toEqual({ name: 'Bún ốc', slug: 'bun-oc', originStory: 'Món quà sáng.' });
        expect(refresh).not.toHaveBeenCalled();
    });

    it('shows a taken slug next to the slug field', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(409, { error: 'Slug đã được sử dụng' }));
        render(<DishForm mode="create" />);

        await user.type(screen.getByRole('textbox', { name: 'Tên món' }), 'Phở bò');
        await user.click(screen.getByRole('button', { name: 'Tạo món' }));

        await waitFor(() =>
            expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveAccessibleDescription(
                expect.stringContaining('Slug đã được sử dụng'),
            ),
        );
        expect(screen.getByRole('alert')).toHaveTextContent('Slug đã được sử dụng');
        expect(push).not.toHaveBeenCalled();
    });

    it('maps API field errors to Vietnamese messages next to each input', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(
            json(400, {
                error: 'Dữ liệu không hợp lệ',
                details: {
                    formErrors: [],
                    fieldErrors: { name: ['Too big: expected string to have <=200 characters'] },
                },
            }),
        );
        render(<DishForm mode="create" />);

        await user.type(screen.getByRole('textbox', { name: 'Tên món' }), 'Phở');
        await user.click(screen.getByRole('button', { name: 'Tạo món' }));

        await waitFor(() =>
            expect(screen.getByRole('textbox', { name: 'Tên món' })).toHaveAccessibleDescription(
                'Tên món cần từ 1 đến 200 ký tự.',
            ),
        );
        expect(screen.getByRole('alert')).toHaveTextContent('Dữ liệu không hợp lệ');
    });

    it('disables submit while sending', async () => {
        const user = userEvent.setup();
        let resolve: (value: Response) => void = () => {};
        fetchMock.mockReturnValue(new Promise<Response>((done) => (resolve = done)));
        render(<DishForm mode="create" />);

        await user.type(screen.getByRole('textbox', { name: 'Tên món' }), 'Phở');
        await user.click(screen.getByRole('button', { name: 'Tạo món' }));

        expect(screen.getByRole('button', { name: 'Đang tạo...' })).toBeDisabled();
        resolve(json(201, { dish: { ...chaCa, id: 9 } }));
        await waitFor(() => expect(push).toHaveBeenCalled());
    });
});

describe('DishForm edit', () => {
    it('starts with the saved values', () => {
        render(<DishForm mode="edit" dish={chaCa} />);

        expect(screen.getByRole('textbox', { name: 'Tên món' })).toHaveValue('Chả cá');
        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveValue('cha-ca');
        expect(screen.getByRole('textbox', { name: 'Mô tả ngắn' })).toHaveValue(chaCa.description);
        expect(screen.getByRole('textbox', { name: 'Câu chuyện món ăn' })).toHaveValue('');
    });

    it('does not change the slug when the name changes', async () => {
        const user = userEvent.setup();
        render(<DishForm mode="edit" dish={chaCa} />);

        await user.type(screen.getByRole('textbox', { name: 'Tên món' }), ' Lã Vọng');

        expect(screen.getByRole('textbox', { name: 'Slug' })).toHaveValue('cha-ca');
    });

    it('sends nothing when nothing changed', async () => {
        const user = userEvent.setup();
        render(<DishForm mode="edit" dish={chaCa} />);

        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(screen.getByRole('status')).toHaveTextContent('Chưa có thay đổi nào để lưu.');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('patches only the changed fields, clearing an emptied text with null, then refreshes', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(
            json(200, { dish: { ...chaCa, description: null, originStory: 'Gia đình họ Đoàn.' } }),
        );
        render(<DishForm mode="edit" dish={chaCa} />);

        await user.clear(screen.getByRole('textbox', { name: 'Mô tả ngắn' }));
        await user.type(screen.getByRole('textbox', { name: 'Câu chuyện món ăn' }), 'Gia đình họ Đoàn.');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(await screen.findByText('Đã lưu thông tin món.')).toBeInTheDocument();
        const request = lastRequest();
        expect(request.url).toBe('/api/v1/admin/dishes/3');
        expect(request.method).toBe('PATCH');
        expect(request.body).toEqual({ description: null, originStory: 'Gia đình họ Đoàn.' });
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('uses the saved response as the new baseline', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(200, { dish: { ...chaCa, name: 'Chả cá Lã Vọng' } }));
        render(<DishForm mode="edit" dish={chaCa} />);

        await user.type(screen.getByRole('textbox', { name: 'Tên món' }), ' Lã Vọng');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
        await screen.findByText('Đã lưu thông tin món.');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('status')).toHaveTextContent('Chưa có thay đổi nào để lưu.');
    });

    it('shows the session-expired message on 401', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(401, { error: 'Bạn chưa đăng nhập' }));
        render(<DishForm mode="edit" dish={chaCa} />);

        await user.type(screen.getByRole('textbox', { name: 'Tên món' }), '!');
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
        );
    });
});

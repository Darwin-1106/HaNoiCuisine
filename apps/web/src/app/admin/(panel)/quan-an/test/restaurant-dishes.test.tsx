// Restaurant dishes tests: signature switch PUT, unlink DELETE, picker search and link, rollback and error messages
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from '@/test/fixtures';
import { RestaurantDishes } from '../restaurant-dishes';
import { dishItems, json, phoThin, requestAt } from './fixtures';

const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), refresh }),
    usePathname: () => '/admin/quan-an/1',
}));

const fetchMock = vi.fn();

function renderDishes(links = phoThin.dishes) {
    return render(
        <RestaurantDishes restaurantId={1} links={links} dishes={page(dishItems, { total: 2, limit: 20 })} />,
    );
}

function linkedRow(name: string) {
    const list = screen.getByRole('list', { name: 'Món đã gắn' });
    return within(list)
        .getAllByRole('listitem')
        .find((item) => within(item).queryByText(name)) as HTMLElement;
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

describe('RestaurantDishes', () => {
    it('lists linked dishes with their signature state', () => {
        renderDishes();

        expect(within(linkedRow('Phở bò')).getByRole('switch', { name: 'Món ký tên: Phở bò' })).toHaveAttribute(
            'aria-checked',
            'true',
        );
        expect(within(linkedRow('Quẩy giòn')).getByRole('switch', { name: 'Món ký tên: Quẩy giòn' })).toHaveAttribute(
            'aria-checked',
            'false',
        );
        expect(screen.getByText('/mon-an/quay-gion')).toBeInTheDocument();
    });

    it('shows an empty message when no dish is linked', () => {
        renderDishes([]);

        expect(screen.getByText('Quán chưa có món nào.')).toBeInTheDocument();
    });

    it('marks a dish as signature with PUT and refreshes', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(200, { restaurantDish: { restaurantId: 1, dishId: 7, signature: true } }));
        renderDishes();

        const toggle = screen.getByRole('switch', { name: 'Món ký tên: Quẩy giòn' });
        await user.click(toggle);

        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
        expect(toggle).toHaveAttribute('aria-checked', 'true');
        expect(requestAt(fetchMock)).toEqual({
            url: '/api/v1/admin/restaurants/1/dishes/7',
            method: 'PUT',
            csrf: '1',
            body: { signature: true },
        });
    });

    it('rolls the signature switch back and shows the API error when the save fails', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(404, { error: 'Không tìm thấy quán hoặc món ăn' }));
        renderDishes();

        const toggle = screen.getByRole('switch', { name: 'Món ký tên: Phở bò' });
        await user.click(toggle);

        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Không tìm thấy quán hoặc món ăn'));
        expect(toggle).toHaveAttribute('aria-checked', 'true');
        expect(refresh).not.toHaveBeenCalled();
    });

    it('unlinks a dish with DELETE', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        renderDishes();

        await user.click(screen.getByRole('button', { name: 'Gỡ Phở bò khỏi quán' }));

        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
        expect(requestAt(fetchMock)).toMatchObject({
            url: '/api/v1/admin/restaurants/1/dishes/1',
            method: 'DELETE',
            csrf: '1',
            body: undefined,
        });
    });

    it('opens the picker, marks linked dishes and links a new one as non-signature', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(200, { restaurantDish: { restaurantId: 1, dishId: 3, signature: false } }));
        renderDishes();

        const opener = screen.getByRole('button', { name: 'Gắn thêm món' });
        expect(opener).toHaveAttribute('aria-expanded', 'false');
        await user.click(opener);
        expect(screen.getByRole('button', { name: 'Đóng' })).toHaveAttribute('aria-expanded', 'true');

        const results = screen.getByRole('list', { name: 'Kết quả tìm món' });
        expect(within(results).getByText('Đã gắn')).toBeInTheDocument();
        expect(within(results).queryByRole('button', { name: 'Gắn Phở bò vào quán' })).not.toBeInTheDocument();

        await user.click(within(results).getByRole('button', { name: 'Gắn Chả cá vào quán' }));

        await waitFor(() => expect(screen.getByText('Đã gắn Chả cá.')).toBeInTheDocument());
        expect(requestAt(fetchMock)).toEqual({
            url: '/api/v1/admin/restaurants/1/dishes/3',
            method: 'PUT',
            csrf: '1',
            body: { signature: false },
        });
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('searches the admin dish list with a trimmed query', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(
            json(200, page([{ id: 8, name: 'Bún chả', slug: 'bun-cha', image: null }], { total: 1, limit: 20 })),
        );
        renderDishes();

        await user.click(screen.getByRole('button', { name: 'Gắn thêm món' }));
        await user.type(screen.getByRole('searchbox', { name: 'Tìm món' }), '  bún  {Enter}');

        await waitFor(() => expect(screen.getByText('Bún chả')).toBeInTheDocument());
        expect(requestAt(fetchMock)).toMatchObject({ url: '/api/v1/admin/dishes?limit=20&q=b%C3%BAn', method: 'GET' });
        expect(screen.getByRole('status')).toHaveTextContent('1 món');
    });

    it('shows the no-result message and asks to search more precisely when results are cut', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValueOnce(json(200, page([], { total: 0, limit: 20 })));
        render(<RestaurantDishes restaurantId={1} links={[]} dishes={page(dishItems, { total: 45, limit: 20 })} />);

        await user.click(screen.getByRole('button', { name: 'Gắn thêm món' }));
        expect(screen.getByRole('status')).toHaveTextContent('Hiển thị 2 trong 45 món, hãy tìm cụ thể hơn.');

        await user.type(screen.getByRole('searchbox', { name: 'Tìm món' }), 'xyz');
        await user.click(screen.getByRole('button', { name: 'Tìm' }));

        await waitFor(() => expect(screen.getByText('Không tìm thấy món phù hợp.')).toBeInTheDocument());
    });

    it('shows the session message with a sign-in link when the search is unauthorized', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(401, { error: 'Bạn chưa đăng nhập' }));
        renderDishes();

        await user.click(screen.getByRole('button', { name: 'Gắn thêm món' }));
        await user.click(screen.getByRole('button', { name: 'Tìm' }));

        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/Phiên đăng nhập đã hết hạn/));
        expect(screen.getByRole('link', { name: 'Đăng nhập lại' })).toHaveAttribute(
            'href',
            '/admin/dang-nhap?next=%2Fadmin%2Fquan-an%2F1',
        );
        expect(requestAt(fetchMock).url).toBe('/api/v1/admin/dishes?limit=20');
    });
});

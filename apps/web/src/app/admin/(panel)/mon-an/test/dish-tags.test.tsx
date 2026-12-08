// Dish tags tests: linked pills from the public detail, PUT to link from the picker, DELETE to unlink, errors and empty states
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminTagListItem } from '@/lib/api/admin-types';
import { DishTags } from '../dish-tags';

const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), refresh }),
}));

const fetchMock = vi.fn();

function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const tags: AdminTagListItem[] = [
    { id: 5, name: 'Ăn tối', slug: 'an-toi', dishCount: 1, restaurantCount: 0 },
    { id: 2, name: 'Đặc sản', slug: 'dac-san', dishCount: 2, restaurantCount: 1 },
    { id: 7, name: 'Món nướng', slug: 'mon-nuong', dishCount: 0, restaurantCount: 0 },
];

function linkedList() {
    return screen.getByRole('list', { name: 'Tag đang gắn' });
}

function lastRequest() {
    const [url, init] = fetchMock.mock.lastCall as [string, RequestInit];
    return { url, method: init.method, body: init.body ? JSON.parse(String(init.body)) : undefined };
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

describe('DishTags', () => {
    it('shows linked tags as pills and offers only the other tags in the picker', () => {
        render(<DishTags dishId={3} tags={tags} linkedSlugs={['dac-san']} />);

        expect(within(linkedList()).getAllByRole('listitem')).toHaveLength(1);
        expect(within(linkedList()).getByText('Đặc sản')).toBeInTheDocument();
        const picker = screen.getByRole('combobox', { name: 'Thêm tag' });
        expect(
            within(picker)
                .getAllByRole('option')
                .map((option) => option.textContent),
        ).toEqual(['Chọn tag...', 'Ăn tối', 'Món nướng']);
    });

    it('links the chosen tag with an empty body and adds its pill', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(200, { dishTag: { dishId: 3, tagId: 7 } }));
        render(<DishTags dishId={3} tags={tags} linkedSlugs={[]} />);
        expect(screen.getByText('Món này chưa có tag.')).toBeInTheDocument();

        await user.selectOptions(screen.getByRole('combobox', { name: 'Thêm tag' }), 'Món nướng');
        await user.click(screen.getByRole('button', { name: 'Thêm tag' }));

        await waitFor(() => expect(within(linkedList()).getByText('Món nướng')).toBeInTheDocument());
        expect(lastRequest()).toEqual({ url: '/api/v1/admin/dishes/3/tags/7', method: 'PUT', body: {} });
        expect(screen.getByRole('combobox', { name: 'Thêm tag' })).toHaveValue('');
        expect(screen.getByText('Đã gắn tag Món nướng.')).toBeInTheDocument();
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('asks for a choice before linking', async () => {
        const user = userEvent.setup();
        render(<DishTags dishId={3} tags={tags} linkedSlugs={[]} />);

        await user.click(screen.getByRole('button', { name: 'Thêm tag' }));

        expect(screen.getByRole('combobox', { name: 'Thêm tag' })).toHaveAccessibleDescription('Chọn một tag để gắn.');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('unlinks a tag from its pill', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        render(<DishTags dishId={3} tags={tags} linkedSlugs={['an-toi', 'dac-san']} />);

        await user.click(screen.getByRole('button', { name: 'Gỡ tag Ăn tối' }));

        await waitFor(() => expect(screen.queryByRole('button', { name: 'Gỡ tag Ăn tối' })).not.toBeInTheDocument());
        expect(lastRequest()).toEqual({ url: '/api/v1/admin/dishes/3/tags/5', method: 'DELETE', body: undefined });
        expect(screen.getByRole('button', { name: 'Gỡ tag Đặc sản' })).toBeInTheDocument();
        expect(screen.getByText('Đã gỡ tag Ăn tối.')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Tag đang gắn' })).toHaveFocus();
    });

    it('keeps the pill and shows the API message when unlinking fails', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(403, { error: 'Bạn không có quyền truy cập' }));
        render(<DishTags dishId={3} tags={tags} linkedSlugs={['an-toi']} />);

        await user.click(screen.getByRole('button', { name: 'Gỡ tag Ăn tối' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Bạn không có quyền truy cập');
        expect(screen.getByRole('button', { name: 'Gỡ tag Ăn tối' })).toBeInTheDocument();
    });

    it('explains when the linked tags could not be read', () => {
        render(<DishTags dishId={3} tags={tags} linkedSlugs={null} />);

        expect(screen.getByText('Chưa đọc được các tag đang gắn. Bạn vẫn có thể gắn thêm tag.')).toBeInTheDocument();
        expect(screen.queryByText('Món này chưa có tag.')).not.toBeInTheDocument();
    });

    it('points to the tags page when no tag exists, and says when every tag is linked', () => {
        const { unmount } = render(<DishTags dishId={3} tags={[]} linkedSlugs={[]} />);
        expect(screen.getByRole('link', { name: 'Tạo tag' })).toHaveAttribute('href', '/admin/tag');
        expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
        unmount();

        render(<DishTags dishId={3} tags={tags} linkedSlugs={['an-toi', 'dac-san', 'mon-nuong']} />);
        expect(screen.getByText('Đã gắn tất cả tag hiện có.')).toBeInTheDocument();
    });
});

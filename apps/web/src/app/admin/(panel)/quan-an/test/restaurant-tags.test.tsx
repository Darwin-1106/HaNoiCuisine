// Restaurant tags tests: link with PUT, unlink with DELETE, per-tag result labels, errors, network failure and empty state
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from '@/test/fixtures';
import { RestaurantTags } from '../restaurant-tags';
import { json, requestAt, tagItems } from './fixtures';

const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), refresh }),
    usePathname: () => '/admin/quan-an/1',
}));

const fetchMock = vi.fn();

async function openPicker() {
    const user = userEvent.setup();
    render(<RestaurantTags restaurantId={1} tags={page(tagItems, { total: 2, limit: 20 })} />);
    await user.click(screen.getByRole('button', { name: 'Gắn hoặc gỡ thẻ' }));
    return user;
}

function tagRow(name: string) {
    return within(screen.getByRole('list', { name: 'Kết quả tìm thẻ' }))
        .getAllByRole('listitem')
        .find((item) => within(item).queryByText(name)) as HTMLElement;
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

describe('RestaurantTags', () => {
    it('links a tag with PUT and no body, then labels it', async () => {
        fetchMock.mockResolvedValue(json(200, { restaurantTag: { restaurantId: 1, tagId: 4 } }));
        const user = await openPicker();

        await user.click(screen.getByRole('button', { name: 'Gắn thẻ Ăn sáng' }));

        await waitFor(() => expect(within(tagRow('Ăn sáng')).getByText('Vừa gắn')).toBeInTheDocument());
        expect(requestAt(fetchMock)).toEqual({
            url: '/api/v1/admin/restaurants/1/tags/4',
            method: 'PUT',
            csrf: '1',
            body: undefined,
        });
        expect(within(tagRow('Gia truyền')).queryByText(/Vừa/)).not.toBeInTheDocument();
        expect(refresh).not.toHaveBeenCalled();
    });

    it('unlinks a tag with DELETE', async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        const user = await openPicker();

        await user.click(screen.getByRole('button', { name: 'Gỡ thẻ Gia truyền' }));

        await waitFor(() => expect(within(tagRow('Gia truyền')).getByText('Vừa gỡ')).toBeInTheDocument());
        expect(requestAt(fetchMock)).toMatchObject({ url: '/api/v1/admin/restaurants/1/tags/2', method: 'DELETE' });
    });

    it('shows the API error and leaves the tag unlabelled when linking fails', async () => {
        fetchMock.mockResolvedValue(json(404, { error: 'Không tìm thấy quán hoặc thẻ' }));
        const user = await openPicker();

        await user.click(screen.getByRole('button', { name: 'Gắn thẻ Ăn sáng' }));

        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Không tìm thấy quán hoặc thẻ'));
        expect(within(tagRow('Ăn sáng')).queryByText('Vừa gắn')).not.toBeInTheDocument();
    });

    it('shows a connection message when the network fails', async () => {
        fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
        const user = await openPicker();

        await user.click(screen.getByRole('button', { name: 'Gỡ thẻ Ăn sáng' }));

        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Không kết nối được máy chủ'));
    });

    it('searches the admin tag list', async () => {
        fetchMock.mockResolvedValue(
            json(200, page([{ id: 9, name: 'Vỉa hè', slug: 'via-he', dishCount: 0, restaurantCount: 1 }])),
        );
        const user = await openPicker();

        await user.type(screen.getByRole('searchbox', { name: 'Tìm thẻ' }), 'vỉa{Enter}');

        await waitFor(() => expect(screen.getByText('Vỉa hè')).toBeInTheDocument());
        expect(requestAt(fetchMock).url).toBe('/api/v1/admin/tags?limit=20&q=v%E1%BB%89a');
    });

    it('links to the tag page when no tag exists yet', () => {
        render(<RestaurantTags restaurantId={1} tags={page([], { total: 0, limit: 20 })} />);

        expect(screen.getByRole('link', { name: 'Tạo thẻ' })).toHaveAttribute('href', '/admin/tag');
        expect(screen.queryByRole('button', { name: 'Gắn hoặc gỡ thẻ' })).not.toBeInTheDocument();
    });
});

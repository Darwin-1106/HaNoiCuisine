// Own review tests: create, edit, delete with confirm, validation, API errors, 409 switch and page refresh
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import type { Review } from '@/lib/api/types';
import { revalidateRestaurant } from '../actions';
import { CONFLICT_NOTICE, OwnReview } from '../own-review';
import { COMMENT_ERROR, RATING_ERROR } from '../review-form';

vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));
vi.mock('../actions', () => ({ revalidateRestaurant: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: vi.fn() }));

const refresh = vi.fn();
const slug = 'pho-thin-lo-duc';
const path = '/quan-an/pho-thin-lo-duc';

const mine: Review = {
    id: 9,
    rating: 4,
    comment: 'Nước dùng ngọt.',
    createdAt: '2026-12-01T03:00:00.000Z',
    user: { name: 'Toàn' },
};

function setup(initialReview: Review | null = null) {
    const user = userEvent.setup();
    const view = render(<OwnReview slug={slug} path={path} initialReview={initialReview} />);
    return { user, ...view };
}

async function openCreateForm(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole('button', { name: 'Viết đánh giá' }));
    return screen.getByRole('form', { name: 'Viết đánh giá' });
}

describe('OwnReview without a review', () => {
    beforeEach(() => {
        vi.mocked(useRouter).mockReturnValue({ refresh } as unknown as ReturnType<typeof useRouter>);
        vi.mocked(revalidateRestaurant).mockResolvedValue(undefined);
    });

    it('opens the create form with an accessible star radio group and focuses it', async () => {
        const { user } = setup();
        expect(screen.queryByRole('form')).not.toBeInTheDocument();

        await openCreateForm(user);

        const group = screen.getByRole('group', { name: 'Số sao' });
        const stars = within(group).getAllByRole('radio');
        expect(stars.map((star) => star.getAttribute('value'))).toEqual(['1', '2', '3', '4', '5']);
        expect(within(group).getByRole('radio', { name: '1 sao' })).toHaveFocus();
        expect(screen.getByLabelText(/Nhận xét/)).toBeInTheDocument();
    });

    it('lets the keyboard choose the rating with arrow keys', async () => {
        const { user } = setup();
        await openCreateForm(user);

        await user.keyboard('{ArrowRight}{ArrowRight}');

        expect(screen.getByRole('radio', { name: '3 sao' })).toBeChecked();
        expect(screen.getByRole('radio', { name: '3 sao' })).toHaveFocus();
    });

    it('posts the rating and trimmed comment, then refreshes the page', async () => {
        vi.mocked(apiFetch).mockResolvedValue({ review: { ...mine, rating: 5, comment: 'Rất ngon' } });
        const { user } = setup();
        await openCreateForm(user);

        await user.click(screen.getByRole('radio', { name: '5 sao' }));
        await user.type(screen.getByLabelText(/Nhận xét/), '  Rất ngon  ');
        await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));

        expect(apiFetch).toHaveBeenCalledWith('/restaurants/pho-thin-lo-duc/reviews', {
            method: 'POST',
            json: { rating: 5, comment: 'Rất ngon' },
        });
        expect(await screen.findByRole('heading', { name: 'Đánh giá của bạn' })).toBeInTheDocument();
        expect(screen.getByRole('img', { name: '5,0 trên 5 sao' })).toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('Cảm ơn bạn, đánh giá đã được đăng.');
        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
        expect(revalidateRestaurant).toHaveBeenCalledWith(slug);
    });

    it('omits the comment key when the comment is empty', async () => {
        vi.mocked(apiFetch).mockResolvedValue({ review: { ...mine, rating: 3, comment: null } });
        const { user } = setup();
        await openCreateForm(user);

        await user.click(screen.getByRole('radio', { name: '3 sao' }));
        await user.type(screen.getByLabelText(/Nhận xét/), '   ');
        await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));

        expect(apiFetch).toHaveBeenCalledWith('/restaurants/pho-thin-lo-duc/reviews', {
            method: 'POST',
            json: { rating: 3 },
        });
    });

    it('requires a rating before sending anything', async () => {
        const { user } = setup();
        await openCreateForm(user);

        await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));

        expect(screen.getByText(RATING_ERROR)).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '1 sao' })).toHaveFocus();
        expect(screen.getByRole('group', { name: 'Số sao' })).toHaveAccessibleDescription(RATING_ERROR);
        expect(apiFetch).not.toHaveBeenCalled();
    });

    it('rejects a comment longer than 2000 characters', async () => {
        const { user } = setup();
        await openCreateForm(user);
        await user.click(screen.getByRole('radio', { name: '4 sao' }));
        fireEvent.change(screen.getByLabelText(/Nhận xét/), { target: { value: 'a'.repeat(2001) } });

        await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));

        expect(screen.getByLabelText(/Nhận xét/)).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByLabelText(/Nhận xét/)).toHaveAccessibleDescription(COMMENT_ERROR);
        expect(apiFetch).not.toHaveBeenCalled();
    });

    it('renders the comment error before moving focus, so it is read with the field', async () => {
        const { user } = setup();
        await openCreateForm(user);
        await user.click(screen.getByRole('radio', { name: '4 sao' }));
        const field = screen.getByLabelText(/Nhận xét/);
        fireEvent.change(field, { target: { value: 'a'.repeat(2001) } });
        const seen: (string | null)[] = [];
        field.addEventListener('focus', () => seen.push(field.getAttribute('aria-invalid')));

        await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));

        expect(field).toHaveFocus();
        expect(seen).toEqual(['true']);
    });

    it('maps API field errors to Vietnamese messages', async () => {
        vi.mocked(apiFetch).mockRejectedValue(
            new ApiError(400, 'Dữ liệu không hợp lệ', {
                comment: ['Too small: expected string to have >=1 characters'],
            }),
        );
        const { user } = setup();
        await openCreateForm(user);
        await user.click(screen.getByRole('radio', { name: '4 sao' }));
        await user.type(screen.getByLabelText(/Nhận xét/), 'x');

        await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));

        expect(await screen.findByText(COMMENT_ERROR)).toBeInTheDocument();
        expect(screen.queryByText(/Too small/)).not.toBeInTheDocument();
        expect(refresh).not.toHaveBeenCalled();
    });

    it('prompts to sign in again when the session expired', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(401, 'Bạn chưa đăng nhập'));
        const { user } = setup();
        await openCreateForm(user);
        await user.click(screen.getByRole('radio', { name: '4 sao' }));

        await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));

        const alert = await screen.findByText(/Phiên đăng nhập đã hết hạn/);
        expect(alert).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
            'href',
            '/dang-nhap?next=%2Fquan-an%2Fpho-thin-lo-duc',
        );
        expect(screen.getByRole('form', { name: 'Viết đánh giá' })).toBeInTheDocument();
    });

    it('shows the API message for other errors', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(404, 'Không tìm thấy quán'));
        const { user } = setup();
        await openCreateForm(user);
        await user.click(screen.getByRole('radio', { name: '2 sao' }));

        await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));

        const form = screen.getByRole('form', { name: 'Viết đánh giá' });
        await waitFor(() => expect(within(form).getByRole('alert')).toHaveTextContent('Không tìm thấy quán'));
        expect(screen.queryByRole('link', { name: 'Đăng nhập' })).not.toBeInTheDocument();
        expect(refresh).not.toHaveBeenCalled();
    });

    it('switches to editing the existing review on 409', async () => {
        vi.mocked(apiFetch).mockImplementation(async (url, init) => {
            if (init?.method === 'POST') {
                throw new ApiError(409, 'Bạn đã đánh giá quán này');
            }
            expect(url).toBe('/restaurants/pho-thin-lo-duc/reviews/me');
            return { review: mine };
        });
        const { user } = setup();
        await openCreateForm(user);
        await user.click(screen.getByRole('radio', { name: '5 sao' }));

        await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));

        const form = await screen.findByRole('form', { name: 'Sửa đánh giá' });
        expect(within(form).getByRole('radio', { name: '4 sao' })).toBeChecked();
        expect(within(form).getByLabelText(/Nhận xét/)).toHaveValue('Nước dùng ngọt.');
        expect(screen.getByRole('status')).toHaveTextContent(CONFLICT_NOTICE);
        await waitFor(() => expect(refresh).toHaveBeenCalled());
    });

    it('cancels the form and returns focus to the opener', async () => {
        const { user } = setup();
        await openCreateForm(user);

        await user.click(screen.getByRole('button', { name: 'Huỷ' }));

        expect(screen.queryByRole('form')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Viết đánh giá' })).toHaveFocus();
    });
});

describe('OwnReview with a review', () => {
    beforeEach(() => {
        vi.mocked(useRouter).mockReturnValue({ refresh } as unknown as ReturnType<typeof useRouter>);
        vi.mocked(revalidateRestaurant).mockResolvedValue(undefined);
    });

    it('shows the review as "Đánh giá của bạn" with edit and delete actions', () => {
        setup(mine);

        const card = within(screen.getByRole('region', { name: 'Đánh giá của bạn' }));
        expect(card.getByRole('img', { name: '4,0 trên 5 sao' })).toBeInTheDocument();
        expect(card.getByText('Nước dùng ngọt.')).toBeInTheDocument();
        expect(card.getByRole('button', { name: 'Sửa' })).toBeInTheDocument();
        expect(card.getByRole('button', { name: 'Xoá' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Viết đánh giá' })).not.toBeInTheDocument();
    });

    it('patches only the changed rating', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        const { user } = setup(mine);
        await user.click(screen.getByRole('button', { name: 'Sửa' }));
        expect(screen.getByRole('radio', { name: '4 sao' })).toHaveFocus();

        await user.click(screen.getByRole('radio', { name: '2 sao' }));
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(apiFetch).toHaveBeenCalledWith('/restaurants/pho-thin-lo-duc/reviews/me', {
            method: 'PATCH',
            json: { rating: 2 },
        });
        expect(await screen.findByRole('img', { name: '2,0 trên 5 sao' })).toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('Đã lưu thay đổi.');
        expect(screen.getByRole('button', { name: 'Sửa' })).toHaveFocus();
        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    });

    it('sends comment null to clear the comment', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        const { user } = setup(mine);
        await user.click(screen.getByRole('button', { name: 'Sửa' }));

        await user.clear(screen.getByLabelText(/Nhận xét/));
        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(apiFetch).toHaveBeenCalledWith('/restaurants/pho-thin-lo-duc/reviews/me', {
            method: 'PATCH',
            json: { comment: null },
        });
        expect(await screen.findByText('Bạn chưa viết nhận xét.')).toBeInTheDocument();
    });

    it('closes the form without a request when nothing changed', async () => {
        const { user } = setup(mine);
        await user.click(screen.getByRole('button', { name: 'Sửa' }));

        await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

        expect(apiFetch).not.toHaveBeenCalled();
        expect(screen.queryByRole('form')).not.toBeInTheDocument();
    });

    it('asks for confirmation, then deletes the review and refreshes', async () => {
        vi.mocked(apiFetch).mockResolvedValue(undefined);
        const { user } = setup(mine);

        await user.click(screen.getByRole('button', { name: 'Xoá' }));
        const confirm = screen.getByRole('group', { name: 'Xoá đánh giá của bạn? Không thể hoàn tác.' });
        expect(within(confirm).getByRole('button', { name: 'Giữ lại' })).toHaveFocus();
        expect(apiFetch).not.toHaveBeenCalled();

        await user.click(within(confirm).getByRole('button', { name: 'Xoá đánh giá' }));

        expect(apiFetch).toHaveBeenCalledWith('/restaurants/pho-thin-lo-duc/reviews/me', { method: 'DELETE' });
        expect(await screen.findByRole('button', { name: 'Viết đánh giá' })).toHaveFocus();
        expect(screen.queryByRole('region', { name: 'Đánh giá của bạn' })).not.toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('Đã xoá đánh giá của bạn.');
        await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
        expect(revalidateRestaurant).toHaveBeenCalledWith(slug);
    });

    it('keeps the review when the confirmation is cancelled', async () => {
        const { user } = setup(mine);
        await user.click(screen.getByRole('button', { name: 'Xoá' }));

        await user.click(screen.getByRole('button', { name: 'Giữ lại' }));

        expect(apiFetch).not.toHaveBeenCalled();
        expect(screen.getByRole('button', { name: 'Xoá' })).toHaveFocus();
        expect(screen.getByRole('region', { name: 'Đánh giá của bạn' })).toBeInTheDocument();
    });

    it('treats a 404 on delete as already deleted', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(404, 'Không tìm thấy đánh giá'));
        const { user } = setup(mine);
        await user.click(screen.getByRole('button', { name: 'Xoá' }));

        await user.click(screen.getByRole('button', { name: 'Xoá đánh giá' }));

        expect(await screen.findByRole('button', { name: 'Viết đánh giá' })).toBeInTheDocument();
        await waitFor(() => expect(refresh).toHaveBeenCalled());
    });

    it('keeps the review and shows the message when delete fails', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(500, 'Lỗi máy chủ'));
        const { user } = setup(mine);
        await user.click(screen.getByRole('button', { name: 'Xoá' }));

        await user.click(screen.getByRole('button', { name: 'Xoá đánh giá' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Lỗi máy chủ');
        expect(screen.getByRole('region', { name: 'Đánh giá của bạn' })).toBeInTheDocument();
        expect(refresh).not.toHaveBeenCalled();
    });

    it('prompts to sign in when the session expired while deleting', async () => {
        vi.mocked(apiFetch).mockRejectedValue(new ApiError(401, 'Bạn chưa đăng nhập'));
        const { user } = setup(mine);
        await user.click(screen.getByRole('button', { name: 'Xoá' }));

        await user.click(screen.getByRole('button', { name: 'Xoá đánh giá' }));

        expect(await screen.findByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
            'href',
            '/dang-nhap?next=%2Fquan-an%2Fpho-thin-lo-duc',
        );
    });

    it('follows the server review after a refresh', () => {
        const { rerender } = setup(mine);

        rerender(<OwnReview slug={slug} path={path} initialReview={{ ...mine, rating: 1, comment: null }} />);

        expect(screen.getByRole('img', { name: '1,0 trên 5 sao' })).toBeInTheDocument();
        rerender(<OwnReview slug={slug} path={path} initialReview={null} />);
        expect(screen.getByRole('button', { name: 'Viết đánh giá' })).toBeInTheDocument();
    });
});

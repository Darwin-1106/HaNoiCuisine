// Visibility switch tests: optimistic PATCH with the new state, server value kept, rollback and error on failure
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VisibilityToggle } from '../visibility-toggle';
import { json, requestAt } from './fixtures';

const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), refresh }),
    usePathname: () => '/admin/quan-an',
}));

const fetchMock = vi.fn();

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

describe('VisibilityToggle', () => {
    it('hides a published restaurant with PATCH and refreshes', async () => {
        const user = userEvent.setup();
        let resolve: (value: Response) => void = () => {};
        fetchMock.mockReturnValue(new Promise<Response>((done) => (resolve = done)));
        render(<VisibilityToggle restaurantId={4} restaurantName="Bánh cuốn Bà Hoành" published />);

        const toggle = screen.getByRole('switch', { name: 'Hiển thị công khai: Bánh cuốn Bà Hoành' });
        await user.click(toggle);

        expect(toggle).toHaveAttribute('aria-checked', 'false');
        expect(toggle).toBeDisabled();
        expect(requestAt(fetchMock)).toEqual({
            url: '/api/v1/admin/restaurants/4/visibility',
            method: 'PATCH',
            csrf: '1',
            body: { published: false },
        });

        resolve(json(200, { restaurant: { id: 4, published: false } }));
        await waitFor(() => expect(toggle).toBeEnabled());
        expect(toggle).toHaveAttribute('aria-checked', 'false');
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('rolls back and explains the error when the API refuses', async () => {
        const user = userEvent.setup();
        fetchMock.mockResolvedValue(json(404, { error: 'Không tìm thấy quán' }));
        render(<VisibilityToggle restaurantId={4} restaurantName="Bánh cuốn Bà Hoành" published={false} />);

        const toggle = screen.getByRole('switch', { name: 'Hiển thị công khai: Bánh cuốn Bà Hoành' });
        await user.click(toggle);

        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Không tìm thấy quán'));
        expect(toggle).toHaveAttribute('aria-checked', 'false');
        expect(requestAt(fetchMock).body).toEqual({ published: true });
    });

    it('shows a visible label and hint in the card variant', () => {
        render(<VisibilityToggle variant="card" restaurantId={1} restaurantName="Phở Thìn" published />);

        expect(screen.getByRole('switch', { name: 'Hiển thị công khai' })).toHaveAccessibleDescription(
            'Tắt để ẩn quán khỏi trang web.',
        );
        expect(screen.getByText('Hiển thị công khai')).toBeVisible();
    });
});

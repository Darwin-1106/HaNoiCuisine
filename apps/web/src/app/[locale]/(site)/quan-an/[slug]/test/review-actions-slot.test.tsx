// Review and favorite slot tests: sign-in prompt, outage notice, create button, own review and favorite toggle
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FavoriteSlot, ReviewActionsSlot } from '../review-actions-slot';

vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));
vi.mock('../actions', () => ({ revalidateRestaurant: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: vi.fn(() => ({ refresh: vi.fn() })) }));

const slug = 'pho-thin-lo-duc';

describe('ReviewActionsSlot', () => {
    it('asks anonymous readers to sign in and shows no form', () => {
        render(<ReviewActionsSlot slug={slug} viewer={{ status: 'anonymous' }} />);

        expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
            'href',
            '/dang-nhap?next=%2Fquan-an%2Fpho-thin-lo-duc',
        );
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('explains when the own review could not be loaded', () => {
        render(<ReviewActionsSlot slug={slug} viewer={{ status: 'unavailable' }} />);

        expect(screen.getByText(/Chưa tải được đánh giá của bạn/)).toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('offers to write a review when the reader has none', () => {
        render(<ReviewActionsSlot slug={slug} viewer={{ status: 'signed-in', review: null, saved: false }} />);

        expect(screen.getByRole('button', { name: 'Viết đánh giá' })).toBeInTheDocument();
    });
});

describe('FavoriteSlot', () => {
    it('renders nothing for anonymous or unavailable viewers', () => {
        const { container, rerender } = render(<FavoriteSlot slug={slug} viewer={{ status: 'anonymous' }} />);
        expect(container).toBeEmptyDOMElement();

        rerender(<FavoriteSlot slug={slug} viewer={{ status: 'unavailable' }} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('renders the toggle with the saved state', () => {
        render(<FavoriteSlot slug={slug} viewer={{ status: 'signed-in', review: null, saved: true }} />);

        expect(screen.getByRole('button', { name: 'Lưu quán' })).toHaveAttribute('aria-pressed', 'true');
    });
});

// Review and favorite slot tests: sign-in prompt, outage notice, create button, favorite toggle and English UI
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/intl';
import { FavoriteSlot, ReviewActionsSlot } from '../review-actions-slot';

vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));
vi.mock('../actions', () => ({ revalidateRestaurant: vi.fn() }));
vi.mock('next/navigation', () => ({
    useRouter: vi.fn(() => ({ refresh: vi.fn() })),
    usePathname: vi.fn(() => '/quan-an/pho-thin-lo-duc'),
    redirect: vi.fn(),
    permanentRedirect: vi.fn(),
}));

const slug = 'pho-thin-lo-duc';

describe('ReviewActionsSlot', () => {
    it('asks anonymous readers to sign in and shows no form', () => {
        renderWithIntl(<ReviewActionsSlot slug={slug} viewer={{ status: 'anonymous' }} />);

        expect(screen.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute(
            'href',
            '/dang-nhap?next=%2Fquan-an%2Fpho-thin-lo-duc',
        );
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('explains when the own review could not be loaded', () => {
        renderWithIntl(<ReviewActionsSlot slug={slug} viewer={{ status: 'unavailable' }} />);

        expect(screen.getByText(/Chưa tải được đánh giá của bạn/)).toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('offers to write a review when the reader has none', () => {
        renderWithIntl(<ReviewActionsSlot slug={slug} viewer={{ status: 'signed-in', review: null, saved: false }} />);

        expect(screen.getByRole('button', { name: 'Viết đánh giá' })).toBeInTheDocument();
    });
});

describe('ReviewActionsSlot in English', () => {
    it('asks anonymous readers to sign in on the English sign-in page', () => {
        renderWithIntl(<ReviewActionsSlot slug={slug} viewer={{ status: 'anonymous' }} />, { locale: 'en' });

        expect(screen.getByText(/to write a review and save this restaurant/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
            'href',
            '/en/dang-nhap?next=%2Fen%2Fquan-an%2Fpho-thin-lo-duc',
        );
    });

    it('explains the outage and offers the review button in English', () => {
        const { rerender } = renderWithIntl(<ReviewActionsSlot slug={slug} viewer={{ status: 'unavailable' }} />, {
            locale: 'en',
        });
        expect(screen.getByText("Couldn't load your review. Please reload the page later.")).toBeInTheDocument();

        rerender(<ReviewActionsSlot slug={slug} viewer={{ status: 'signed-in', review: null, saved: false }} />);
        expect(screen.getByRole('button', { name: 'Write a review' })).toBeInTheDocument();
    });
});

describe('FavoriteSlot', () => {
    it('renders nothing for anonymous or unavailable viewers', () => {
        const { container, rerender } = renderWithIntl(<FavoriteSlot slug={slug} viewer={{ status: 'anonymous' }} />);
        expect(container).toBeEmptyDOMElement();

        rerender(<FavoriteSlot slug={slug} viewer={{ status: 'unavailable' }} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('renders the toggle with the saved state', () => {
        renderWithIntl(<FavoriteSlot slug={slug} viewer={{ status: 'signed-in', review: null, saved: true }} />);

        expect(screen.getByRole('button', { name: 'Lưu quán' })).toHaveAttribute('aria-pressed', 'true');
    });
});

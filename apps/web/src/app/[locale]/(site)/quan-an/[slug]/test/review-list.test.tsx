// Review list tests: newest-first order, initials, stars, optional comment, relative dates and English UI
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Review } from '@/lib/api/types';
import { renderWithIntl } from '@/test/intl';
import { formatRelativeDate, initials, ReviewList } from '../review-list';

const now = new Date('2026-12-07T12:00:00.000Z');

const reviews: Review[] = [
    { id: 1, rating: 3, comment: null, createdAt: '2026-11-07T12:00:00.000Z', user: { name: 'Trần Khoa' } },
    {
        id: 2,
        rating: 5,
        comment: 'Nước dùng trong, ngọt xương.',
        createdAt: '2026-11-23T12:00:00.000Z',
        user: { name: 'Lan Minh' },
    },
];

describe('ReviewList', () => {
    it('renders reviews newest first with name, stars, comment and date', () => {
        renderWithIntl(<ReviewList reviews={reviews} now={now} />);

        const items = within(screen.getByRole('list', { name: 'Danh sách đánh giá' })).getAllByRole('listitem');
        expect(items).toHaveLength(2);

        const first = within(items[0]);
        expect(first.getByText('Lan Minh')).toBeInTheDocument();
        expect(first.getByText('LM')).toHaveAttribute('aria-hidden', 'true');
        expect(first.getByRole('img', { name: '5,0 trên 5 sao' })).toBeInTheDocument();
        expect(first.getByText('Nước dùng trong, ngọt xương.')).toBeInTheDocument();
        expect(first.getByText('2 tuần trước')).toHaveAttribute('dateTime', '2026-11-23T12:00:00.000Z');

        const second = within(items[1]);
        expect(second.getByText('Trần Khoa')).toBeInTheDocument();
        expect(second.getByRole('img', { name: '3,0 trên 5 sao' })).toBeInTheDocument();
        expect(second.getByText('1 tháng trước')).toBeInTheDocument();
    });

    it('shows a short message when there are no reviews', () => {
        renderWithIntl(<ReviewList reviews={[]} now={now} />);

        expect(screen.getByText('Chưa có đánh giá nào cho quán này.')).toBeInTheDocument();
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });
});

describe('ReviewList in English', () => {
    it('labels the list and dates in English', () => {
        renderWithIntl(<ReviewList reviews={reviews} now={now} />, { locale: 'en' });

        const items = within(screen.getByRole('list', { name: 'Reviews' })).getAllByRole('listitem');
        expect(within(items[0]).getByRole('img', { name: '5.0 out of 5 stars' })).toBeInTheDocument();
        expect(within(items[0]).getByText('2 weeks ago')).toHaveAttribute('title', '23 November 2026');
        expect(within(items[1]).getByText('1 month ago')).toBeInTheDocument();
    });

    it('shows the English empty message', () => {
        renderWithIntl(<ReviewList reviews={[]} now={now} />, { locale: 'en' });

        expect(screen.getByText('No reviews for this restaurant yet.')).toBeInTheDocument();
    });
});

describe('formatRelativeDate', () => {
    it('uses relative wording for recent dates and a full date after a year', () => {
        expect(formatRelativeDate('2026-12-07T11:59:30.000Z', 'vi', 'Vừa xong', now)).toBe('Vừa xong');
        expect(formatRelativeDate('2026-12-07T11:55:00.000Z', 'vi', 'Vừa xong', now)).toBe('5 phút trước');
        expect(formatRelativeDate('2026-12-07T09:00:00.000Z', 'vi', 'Vừa xong', now)).toBe('3 giờ trước');
        expect(formatRelativeDate('2026-12-06T09:00:00.000Z', 'vi', 'Vừa xong', now)).toBe('1 ngày trước');
        expect(formatRelativeDate('2026-12-08T09:00:00.000Z', 'vi', 'Vừa xong', now)).toBe('Vừa xong');
        expect(formatRelativeDate('2025-11-01T00:00:00.000Z', 'vi', 'Vừa xong', now)).toBe('1 tháng 11, 2025');
    });

    it('formats relative and full dates in English', () => {
        expect(formatRelativeDate('2026-12-07T11:59:30.000Z', 'en', 'Just now', now)).toBe('Just now');
        expect(formatRelativeDate('2026-12-07T11:55:00.000Z', 'en', 'Just now', now)).toBe('5 minutes ago');
        expect(formatRelativeDate('2026-12-06T09:00:00.000Z', 'en', 'Just now', now)).toBe('1 day ago');
        expect(formatRelativeDate('2025-11-01T00:00:00.000Z', 'en', 'Just now', now)).toBe('1 November 2025');
    });
});

describe('initials', () => {
    it('takes the first letters of the first and last words', () => {
        expect(initials('Lan Minh')).toBe('LM');
        expect(initials('  đức  ')).toBe('Đ');
        expect(initials('Nguyễn Văn Ánh')).toBe('NÁ');
        expect(initials('   ')).toBe('?');
    });
});

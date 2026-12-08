// Format helper tests: VND prices and ranges, Hanoi-time dates, labels, best months, cook time, ratings and coordinates
import { describe, expect, it } from 'vitest';
import {
    averageRating,
    DIFFICULTY_LABELS,
    formatBestMonths,
    formatCookTime,
    formatDate,
    formatPrice,
    formatPriceRange,
    TIME_SLOT_LABELS,
    toCoordinates,
} from '../format';

describe('formatPrice', () => {
    it.each([
        [0, '0đ'],
        [500, '500đ'],
        [50000, '50.000đ'],
        [1234567, '1.234.567đ'],
    ])('formats %s as %s', (value, expected) => {
        expect(formatPrice(value)).toBe(expected);
    });
});

describe('formatPriceRange', () => {
    it.each([
        [50000, 80000, '50.000đ – 80.000đ'],
        [50000, 50000, '50.000đ'],
        [0, 30000, '0đ – 30.000đ'],
        [40000, null, 'Từ 40.000đ'],
        [0, null, 'Từ 0đ'],
        [null, 90000, 'Đến 90.000đ'],
        [null, null, null],
    ])('formats %s..%s as %s', (min, max, expected) => {
        expect(formatPriceRange(min, max)).toBe(expected);
    });
});

describe('formatDate', () => {
    it('formats in Vietnamese', () => {
        expect(formatDate('2026-11-28T05:00:00.000Z')).toBe('28 tháng 11, 2026');
    });

    it('uses Asia/Ho_Chi_Minh, not UTC, near midnight', () => {
        expect(formatDate('2026-11-30T18:30:00.000Z')).toBe('1 tháng 12, 2026');
        expect(formatDate('2026-12-31T16:59:00.000Z')).toBe('31 tháng 12, 2026');
        expect(formatDate('2026-12-31T17:00:00.000Z')).toBe('1 tháng 1, 2027');
    });
});

describe('labels', () => {
    it('has Vietnamese time slot labels', () => {
        expect(TIME_SLOT_LABELS).toEqual({ MORNING: 'Sáng', NOON: 'Trưa', AFTERNOON: 'Chiều', EVENING: 'Tối' });
    });

    it('has Vietnamese difficulty labels', () => {
        expect(DIFFICULTY_LABELS).toEqual({ EASY: 'Dễ', MEDIUM: 'Vừa', HARD: 'Khó' });
    });
});

describe('formatBestMonths', () => {
    it.each([
        ['10-2', 'Tháng 10 – 2'],
        ['5-8', 'Tháng 5 – 8'],
        [' 05 - 08 ', 'Tháng 5 – 8'],
        ['Quanh năm', 'Quanh năm'],
        ['1-2-3', '1-2-3'],
        ['123-4', '123-4'],
    ])('formats %j as %j', (value, expected) => {
        expect(formatBestMonths(value)).toBe(expected);
    });

    it.each([null, ''])('returns null for %j', (value) => {
        expect(formatBestMonths(value)).toBeNull();
    });
});

describe('formatCookTime', () => {
    it.each([
        [0, '0 phút'],
        [45, '45 phút'],
        [60, '1 giờ'],
        [90, '1 giờ 30 phút'],
        [125, '2 giờ 5 phút'],
        [180, '3 giờ'],
    ])('formats %s minutes as %s', (value, expected) => {
        expect(formatCookTime(value)).toBe(expected);
    });

    it('returns null for null', () => {
        expect(formatCookTime(null)).toBeNull();
    });
});

describe('averageRating', () => {
    it.each([
        [[5], 5],
        [[5, 4], 4.5],
        [[5, 4, 4], 4.3],
        [[5, 5, 4], 4.7],
        [[1, 2], 1.5],
    ])('averages %j to %s', (ratings, expected) => {
        expect(averageRating(ratings)).toBe(expected);
    });

    it('returns null for no ratings', () => {
        expect(averageRating([])).toBeNull();
    });
});

describe('toCoordinates', () => {
    it('parses decimal strings', () => {
        expect(toCoordinates('21.0285', '105.8542')).toEqual([21.0285, 105.8542]);
    });

    it('accepts the bounds and negatives', () => {
        expect(toCoordinates('90', '-180')).toEqual([90, -180]);
        expect(toCoordinates('-90', '180')).toEqual([-90, 180]);
    });

    it.each([
        [null, '105.85'],
        ['21.02', null],
        [null, null],
        ['abc', '105.85'],
        ['21.02', 'NaN'],
        ['Infinity', '105.85'],
        ['90.0001', '105.85'],
        ['21.02', '180.5'],
        ['-91', '0'],
    ])('returns null for %j, %j', (lat, lng) => {
        expect(toCoordinates(lat, lng)).toBeNull();
    });
});

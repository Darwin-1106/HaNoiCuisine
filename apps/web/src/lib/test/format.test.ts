// Format helper tests: VND prices and ranges, Hanoi-time dates, labels, best months, cook time and scores in vi and en
import { describe, expect, it } from 'vitest';
import {
    averageRating,
    difficultyLabel,
    formatBestMonths,
    formatCookTime,
    formatDate,
    formatPrice,
    formatPriceRange,
    formatScore,
    timeSlotLabel,
    toCoordinates,
} from '../format';

describe('formatPrice', () => {
    it.each([
        [0, '0đ'],
        [500, '500đ'],
        [50000, '50.000đ'],
        [1234567, '1.234.567đ'],
    ])('formats %s as %s in Vietnamese', (value, expected) => {
        expect(formatPrice(value, 'vi')).toBe(expected);
    });

    it.each([
        [0, '0 VND'],
        [50000, '50,000 VND'],
        [1234567, '1,234,567 VND'],
    ])('formats %s as %s in English', (value, expected) => {
        expect(formatPrice(value, 'en')).toBe(expected);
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
    ])('formats %s..%s as %s in Vietnamese', (min, max, expected) => {
        expect(formatPriceRange(min, max, 'vi')).toBe(expected);
    });

    it.each([
        [50000, 80000, '50,000 VND – 80,000 VND'],
        [40000, null, 'From 40,000 VND'],
        [null, 90000, 'Up to 90,000 VND'],
        [null, null, null],
    ])('formats %s..%s as %s in English', (min, max, expected) => {
        expect(formatPriceRange(min, max, 'en')).toBe(expected);
    });
});

describe('formatDate', () => {
    it('formats in Vietnamese and in British English', () => {
        expect(formatDate('2026-11-28T05:00:00.000Z', 'vi')).toBe('28 tháng 11, 2026');
        expect(formatDate('2026-11-28T05:00:00.000Z', 'en')).toBe('28 November 2026');
    });

    it('uses Asia/Ho_Chi_Minh, not UTC, near midnight', () => {
        expect(formatDate('2026-11-30T18:30:00.000Z', 'vi')).toBe('1 tháng 12, 2026');
        expect(formatDate('2026-12-31T16:59:00.000Z', 'vi')).toBe('31 tháng 12, 2026');
        expect(formatDate('2026-12-31T17:00:00.000Z', 'vi')).toBe('1 tháng 1, 2027');
        expect(formatDate('2026-12-31T17:00:00.000Z', 'en')).toBe('1 January 2027');
    });
});

describe('labels', () => {
    it('has time slot labels in both languages', () => {
        const slots = ['MORNING', 'NOON', 'AFTERNOON', 'EVENING'] as const;

        expect(slots.map((slot) => timeSlotLabel(slot, 'vi'))).toEqual(['Sáng', 'Trưa', 'Chiều', 'Tối']);
        expect(slots.map((slot) => timeSlotLabel(slot, 'en'))).toEqual(['Morning', 'Noon', 'Afternoon', 'Evening']);
    });

    it('has difficulty labels in both languages', () => {
        const levels = ['EASY', 'MEDIUM', 'HARD'] as const;

        expect(levels.map((level) => difficultyLabel(level, 'vi'))).toEqual(['Dễ', 'Vừa', 'Khó']);
        expect(levels.map((level) => difficultyLabel(level, 'en'))).toEqual(['Easy', 'Medium', 'Hard']);
    });
});

describe('formatBestMonths', () => {
    it.each([
        ['10-2', 'Tháng 10 – 2'],
        ['5-8', 'Tháng 5 – 8'],
        [' 05 - 08 ', 'Tháng 5 – 8'],
        ['12-1', 'Tháng 12 – 1'],
        ['Quanh năm', 'Quanh năm'],
        ['1-2-3', '1-2-3'],
        ['123-4', '123-4'],
        ['0-4', '0-4'],
        ['10-13', '10-13'],
    ])('formats %j as %j in Vietnamese', (value, expected) => {
        expect(formatBestMonths(value, 'vi')).toBe(expected);
    });

    it.each([
        ['10-2', 'October – February'],
        [' 05 - 08 ', 'May – August'],
        ['12-1', 'December – January'],
        ['Quanh năm', 'Quanh năm'],
        ['10-13', '10-13'],
    ])('formats %j as %j in English', (value, expected) => {
        expect(formatBestMonths(value, 'en')).toBe(expected);
    });

    it.each([null, ''])('returns null for %j', (value) => {
        expect(formatBestMonths(value, 'vi')).toBeNull();
        expect(formatBestMonths(value, 'en')).toBeNull();
    });
});

describe('formatCookTime', () => {
    it.each([
        [0, '0 phút', '0 min'],
        [45, '45 phút', '45 min'],
        [60, '1 giờ', '1 hr'],
        [90, '1 giờ 30 phút', '1 hr 30 min'],
        [125, '2 giờ 5 phút', '2 hr 5 min'],
        [180, '3 giờ', '3 hr'],
    ])('formats %s minutes as %s and %s', (value, vi, en) => {
        expect(formatCookTime(value, 'vi')).toBe(vi);
        expect(formatCookTime(value, 'en')).toBe(en);
    });

    it('returns null for null', () => {
        expect(formatCookTime(null, 'vi')).toBeNull();
    });
});

describe('formatScore', () => {
    it('uses one decimal with the locale separator', () => {
        expect(formatScore(4.666, 'vi')).toBe('4,7');
        expect(formatScore(4.666, 'en')).toBe('4.7');
        expect(formatScore(5, 'en')).toBe('5.0');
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

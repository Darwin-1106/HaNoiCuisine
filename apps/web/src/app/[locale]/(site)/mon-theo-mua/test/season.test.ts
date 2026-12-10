// Season helper tests: month-to-season mapping in Hà Nội time, localized names, labels, headlines and month ranges
import { getTranslations } from 'next-intl/server';
import { describe, expect, it } from 'vitest';
import {
    currentSeasonSlug,
    lowerLabel,
    monthRangeText,
    seasonHeadline,
    seasonLabel,
    seasonName,
    sharedMonthRange,
} from '../season';

describe('currentSeasonSlug', () => {
    it.each([
        ['2026-01-15T05:00:00.000Z', 'dong'],
        ['2026-02-01T05:00:00.000Z', 'xuan'],
        ['2026-04-30T05:00:00.000Z', 'xuan'],
        ['2026-05-01T05:00:00.000Z', 'ha'],
        ['2026-07-31T05:00:00.000Z', 'ha'],
        ['2026-08-01T05:00:00.000Z', 'thu'],
        ['2026-10-31T05:00:00.000Z', 'thu'],
        ['2026-11-01T05:00:00.000Z', 'dong'],
        ['2026-12-31T05:00:00.000Z', 'dong'],
        ['2026-04-30T17:00:00.000Z', 'ha'],
        ['2026-10-31T16:59:00.000Z', 'thu'],
    ])('maps %s to %s', (iso, slug) => {
        expect(currentSeasonSlug(new Date(iso))).toBe(slug);
    });
});

describe('season text helpers', () => {
    it('builds Vietnamese names, labels and headlines, with a fallback for unknown seasons', async () => {
        const t = await getTranslations({ locale: 'vi', namespace: 'seasons' });

        expect(seasonName({ name: 'Đông', slug: 'dong' }, t)).toBe('Đông');
        expect(seasonLabel({ name: 'Đông', slug: 'dong' }, t)).toBe('Mùa đông');
        expect(seasonHeadline({ name: 'Hạ', slug: 'ha' }, t)).toBe('Mùa hạ Hà Nội: ăn gì cho mát?');
        expect(seasonName({ name: 'Tết', slug: 'tet' }, t)).toBe('Tết');
        expect(seasonLabel({ name: 'Tết', slug: 'tet' }, t)).toBe('Mùa tết');
        expect(seasonHeadline({ name: 'Tết', slug: 'tet' }, t)).toBe('Mùa tết Hà Nội: ăn gì?');
    });

    it('builds English names, labels and headlines, keeping unknown season names as given', async () => {
        const t = await getTranslations({ locale: 'en', namespace: 'seasons' });

        expect(seasonName({ name: 'Đông', slug: 'dong' }, t)).toBe('Winter');
        expect(seasonLabel({ name: 'Xuân', slug: 'xuan' }, t)).toBe('Spring');
        expect(seasonHeadline({ name: 'Thu', slug: 'thu' }, t)).toBe(
            'Autumn in Hanoi: what to eat for fragrant flavours?',
        );
        expect(seasonName({ name: 'Tết', slug: 'tet' }, t)).toBe('Tết');
        expect(seasonLabel({ name: 'Tết', slug: 'tet' }, t)).toBe('Tết');
        expect(seasonHeadline({ name: 'Tết', slug: 'tet' }, t)).toBe('Tết in Hanoi: what to eat?');
    });

    it('lowercases labels in the page locale', () => {
        expect(lowerLabel('Mùa Đông', 'vi')).toBe('mùa đông');
        expect(lowerLabel('Winter', 'en')).toBe('winter');
    });

    it('finds a shared best-month range only when all dishes share a valid range', () => {
        expect(sharedMonthRange(['10-2', '10-2'])).toEqual({ from: 10, to: 2 });
        expect(sharedMonthRange([' 5 - 8 '])).toEqual({ from: 5, to: 8 });
        expect(sharedMonthRange(['10-2', '11-1'])).toBeNull();
        expect(sharedMonthRange(['quanh năm'])).toBeNull();
        expect(sharedMonthRange(['0-2'])).toBeNull();
        expect(sharedMonthRange(['10-13'])).toBeNull();
        expect(sharedMonthRange([null])).toBeNull();
        expect(sharedMonthRange([])).toBeNull();
    });

    it('describes the shared range in each locale', async () => {
        const vi = await getTranslations({ locale: 'vi', namespace: 'seasons' });
        const en = await getTranslations({ locale: 'en', namespace: 'seasons' });

        expect(monthRangeText({ from: 10, to: 2 }, 'vi', vi)).toBe('ngon nhất từ tháng 10 đến tháng 2');
        expect(monthRangeText({ from: 10, to: 2 }, 'en', en)).toBe('best from October to February');
    });
});

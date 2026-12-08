// Season helper tests: month-to-season mapping in Hà Nội time, labels, headlines and shared month ranges
import { describe, expect, it } from 'vitest';
import { currentSeasonSlug, seasonHeadline, seasonLabel, sharedMonthRange } from '../season';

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
    it('builds labels and headlines', () => {
        expect(seasonLabel('Đông')).toBe('Mùa đông');
        expect(seasonHeadline('ha', 'Hạ')).toBe('Mùa hạ Hà Nội: ăn gì cho mát?');
        expect(seasonHeadline('tet', 'Tết')).toBe('Mùa tết Hà Nội: ăn gì?');
    });

    it('summarises best months only when all dishes share a parseable range', () => {
        expect(sharedMonthRange(['10-2', '10-2'])).toBe('ngon nhất từ tháng 10 đến tháng 2');
        expect(sharedMonthRange(['10-2', '11-1'])).toBeNull();
        expect(sharedMonthRange(['quanh năm'])).toBeNull();
        expect(sharedMonthRange([null])).toBeNull();
        expect(sharedMonthRange([])).toBeNull();
    });
});

// Search param helper tests: first value, trimming, length cap, slug pattern and positive integer bounds
import { describe, expect, it } from 'vitest';
import { getPage, getParam, getPositiveInt, getSlug, getText, type SearchParams } from '../search-params';

describe('getParam', () => {
    it('returns the trimmed value', () => {
        expect(getParam({ q: '  phở  ' }, 'q')).toBe('phở');
    });

    it('uses the first value of an array', () => {
        expect(getParam({ q: ['bún', 'phở'] }, 'q')).toBe('bún');
    });

    it.each<SearchParams>([{}, { q: undefined }, { q: '' }, { q: '   ' }, { q: [] }])(
        'returns undefined for %j',
        (params) => {
            expect(getParam(params, 'q')).toBeUndefined();
        },
    );
});

describe('getText', () => {
    it('caps the length at 100 by default', () => {
        expect(getText({ q: 'a'.repeat(150) }, 'q')).toHaveLength(100);
    });

    it('accepts a custom max length', () => {
        expect(getText({ q: 'phở bò' }, 'q', 3)).toBe('phở');
    });

    it('returns undefined when empty', () => {
        expect(getText({ q: ' ' }, 'q')).toBeUndefined();
    });
});

describe('getSlug', () => {
    it.each(['pho-bo', 'hoan-kiem', 'a1', '36-pho-phuong'])('accepts %s', (value) => {
        expect(getSlug({ s: value }, 's')).toBe(value);
    });

    it('trims before checking', () => {
        expect(getSlug({ s: ' pho-bo ' }, 's')).toBe('pho-bo');
    });

    it.each(['Pho-Bo', 'phở', 'pho--bo', '-pho', 'pho-', 'pho bo', '../admin', 'pho_bo', 'a/b'])(
        'rejects %s',
        (value) => {
            expect(getSlug({ s: value }, 's')).toBeUndefined();
        },
    );
});

describe('getPositiveInt', () => {
    it.each([
        ['1', 1],
        ['50000', 50000],
        ['007', 7],
        ['10000000', 10_000_000],
    ])('parses %s', (value, expected) => {
        expect(getPositiveInt({ n: value }, 'n')).toBe(expected);
    });

    it.each(['0', '-1', '1.5', '1e3', 'abc', '0x10', '10000001', ''])('rejects %j', (value) => {
        expect(getPositiveInt({ n: value }, 'n')).toBeUndefined();
    });

    it('respects a custom max', () => {
        expect(getPositiveInt({ n: '5' }, 'n', 5)).toBe(5);
        expect(getPositiveInt({ n: '6' }, 'n', 5)).toBeUndefined();
    });
});

describe('getPage', () => {
    it.each<[SearchParams, number]>([
        [{}, 1],
        [{ page: '3' }, 3],
        [{ page: '0' }, 1],
        [{ page: 'abc' }, 1],
        [{ page: '10000' }, 10_000],
        [{ page: '10001' }, 1],
        [{ page: ['2', '5'] }, 2],
    ])('reads %j as page %s', (params, expected) => {
        expect(getPage(params)).toBe(expected);
    });
});

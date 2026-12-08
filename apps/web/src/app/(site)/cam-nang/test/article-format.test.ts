// Cẩm nang helper tests: link safety rules, short dates in Hà Nội time, reading time and slug encoding
import { describe, expect, it } from 'vitest';
import { articleHref, formatShortDate, readingMinutes, toSafeLink } from '../_lib/article-format';

describe('toSafeLink', () => {
    it.each([
        ['https://example.com/a', { href: 'https://example.com/a', external: true }],
        ['http://example.com', { href: 'http://example.com/', external: true }],
        ['mailto:a@example.com', { href: 'mailto:a@example.com', external: false }],
        ['/mon-an/pho-bo', { href: '/mon-an/pho-bo', external: false }],
        ['#user-content-fn-1', { href: '#user-content-fn-1', external: false }],
    ])('allows %s', (href, expected) => {
        expect(toSafeLink(href)).toEqual(expected);
    });

    it.each([
        'javascript:alert(1)',
        ' JavaScript:alert(1)',
        'data:text/html,x',
        'vbscript:x',
        'file:///etc/passwd',
        '//evil.example',
        '/\\evil.example',
        'relative/path',
        '',
        undefined,
    ])('rejects %s', (href) => {
        expect(toSafeLink(href)).toBeNull();
    });
});

describe('formatting', () => {
    it('formats dates as dd/mm/yyyy in Hà Nội time', () => {
        expect(formatShortDate('2026-10-19T18:00:00.000Z')).toBe('20/10/2026');
    });

    it('estimates at least one minute of reading', () => {
        expect(readingMinutes('## Ngắn')).toBe(1);
        expect(readingMinutes(Array.from({ length: 1100 }, () => 'phở').join(' '))).toBe(5);
    });

    it('encodes slugs in article paths', () => {
        expect(articleHref('a b/c')).toBe('/cam-nang/a%20b%2Fc');
    });
});

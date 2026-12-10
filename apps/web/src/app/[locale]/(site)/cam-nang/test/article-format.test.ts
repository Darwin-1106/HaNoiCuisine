// Cẩm nang helper tests: link safety rules, short dates in Hà Nội time, reading time and slug encoding
import { describe, expect, it } from 'vitest';
import { articleHref, formatShortDate, localizeSiteLink, readingMinutes, toSafeLink } from '../_lib/article-format';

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

describe('localizeSiteLink', () => {
    it('adds the locale prefix to site paths and leaves the rest alone', () => {
        const site = { href: '/quan-an/pho-thin', external: false };
        expect(localizeSiteLink(site, 'vi')).toBe('/quan-an/pho-thin');
        expect(localizeSiteLink(site, 'en')).toBe('/en/quan-an/pho-thin');
        expect(localizeSiteLink({ href: '/en/mon-an', external: false }, 'vi')).toBe('/mon-an');
        expect(localizeSiteLink({ href: '/', external: false }, 'en')).toBe('/en');
        expect(localizeSiteLink({ href: '#ghi-chu', external: false }, 'en')).toBe('#ghi-chu');
        expect(localizeSiteLink({ href: 'https://example.com/a', external: true }, 'en')).toBe('https://example.com/a');
    });

    it('never prefixes admin or API paths', () => {
        expect(localizeSiteLink({ href: '/admin/quan-an', external: false }, 'en')).toBe('/admin/quan-an');
        expect(localizeSiteLink({ href: '/api/health', external: false }, 'en')).toBe('/api/health');
        expect(localizeSiteLink({ href: '/administrator', external: false }, 'en')).toBe('/en/administrator');
    });
});

describe('formatting', () => {
    it('formats dates as dd/mm/yyyy in Hà Nội time', () => {
        expect(formatShortDate('2026-10-19T18:00:00.000Z', 'vi')).toBe('20/10/2026');
        expect(formatShortDate('2026-10-19T18:00:00.000Z', 'en')).toBe('20/10/2026');
        expect(formatShortDate('2026-10-19T16:59:00.000Z', 'en')).toBe('19/10/2026');
    });

    it('estimates at least one minute of reading', () => {
        expect(readingMinutes('## Ngắn')).toBe(1);
        expect(readingMinutes(Array.from({ length: 1100 }, () => 'phở').join(' '))).toBe(5);
    });

    it('encodes slugs in article paths', () => {
        expect(articleHref('a b/c')).toBe('/cam-nang/a%20b%2Fc');
    });
});

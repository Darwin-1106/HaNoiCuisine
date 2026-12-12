// Navigation helper tests: active section matching and the sign-in link that carries the current localized page and query
import { describe, expect, it } from 'vitest';
import { isActive, signInHref } from '../nav-items';

describe('isActive', () => {
    it('matches home only on the home page', () => {
        expect(isActive('/', '/')).toBe(true);
        expect(isActive('/quan-an', '/')).toBe(false);
    });

    it('matches a section and its detail pages but not prefix look-alikes', () => {
        expect(isActive('/cong-thuc', '/cong-thuc')).toBe(true);
        expect(isActive('/cong-thuc/pho-bo', '/cong-thuc')).toBe(true);
        expect(isActive('/cong-thuc-moi', '/cong-thuc')).toBe(false);
    });
});

describe('signInHref', () => {
    it('adds the encoded current path as next', () => {
        expect(signInHref('/quan-an/pho-thin', 'vi')).toBe('/dang-nhap?next=%2Fquan-an%2Fpho-thin');
    });

    it('keeps the English prefix in next so the reader returns to the English page', () => {
        expect(signInHref('/quan-an/pho-thin', 'en')).toBe('/dang-nhap?next=%2Fen%2Fquan-an%2Fpho-thin');
    });

    it.each(['vi', 'en'] as const)('drops next on home and on the auth pages in %s', (locale) => {
        expect(signInHref('/', locale)).toBe('/dang-nhap');
        expect(signInHref('/dang-nhap', locale)).toBe('/dang-nhap');
        expect(signInHref('/dang-ky', locale)).toBe('/dang-nhap');
    });

    it('keeps the query string in next so filters and searches survive signing in', () => {
        expect(signInHref('/quan-an', 'vi', 'district=hoan-kiem&page=2')).toBe(
            '/dang-nhap?next=%2Fquan-an%3Fdistrict%3Dhoan-kiem%26page%3D2',
        );
        expect(signInHref('/tim-kiem', 'vi', '?q=b%C3%BAn+ch%E1%BA%A3')).toBe(
            '/dang-nhap?next=%2Ftim-kiem%3Fq%3Db%25C3%25BAn%2Bch%25E1%25BA%25A3',
        );
    });

    it('keeps the English prefix and the query together', () => {
        expect(signInHref('/tim-kiem', 'en', 'q=pho')).toBe('/dang-nhap?next=%2Fen%2Ftim-kiem%3Fq%3Dpho');
    });

    it('ignores an empty query', () => {
        expect(signInHref('/quan-an', 'vi', '')).toBe('/dang-nhap?next=%2Fquan-an');
        expect(signInHref('/quan-an', 'vi', '?')).toBe('/dang-nhap?next=%2Fquan-an');
    });

    it('falls back to the path alone when the query would not be a safe same-origin path', () => {
        expect(signInHref('/quan-an', 'vi', 'q=a\\b')).toBe('/dang-nhap?next=%2Fquan-an');
    });

    it.each(['vi', 'en'] as const)('drops the query on home and on the auth pages in %s', (locale) => {
        expect(signInHref('/', locale, 'q=pho')).toBe('/dang-nhap');
        expect(signInHref('/dang-nhap', locale, 'next=%2Fquan-an')).toBe('/dang-nhap');
    });
});

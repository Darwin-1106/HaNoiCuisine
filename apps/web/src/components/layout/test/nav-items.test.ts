// Navigation helper tests: active section matching and the sign-in link that carries the current localized page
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
});

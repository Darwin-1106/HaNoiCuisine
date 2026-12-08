// Navigation helper tests: active section matching and the sign-in link that carries the current page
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
        expect(signInHref('/quan-an/pho-thin')).toBe('/dang-nhap?next=%2Fquan-an%2Fpho-thin');
    });

    it('drops next on home and on the auth pages', () => {
        expect(signInHref('/')).toBe('/dang-nhap');
        expect(signInHref('/dang-nhap')).toBe('/dang-nhap');
        expect(signInHref('/dang-ky')).toBe('/dang-nhap');
    });
});

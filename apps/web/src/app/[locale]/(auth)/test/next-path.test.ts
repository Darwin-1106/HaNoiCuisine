// Next-path helper tests: safe same-origin targets that never loop back to the auth pages, and switch links
import { describe, expect, it } from 'vitest';
import { authNextPath, withNext } from '../_lib/next-path';

describe('authNextPath', () => {
    it('keeps a safe same-origin path with its query', () => {
        expect(authNextPath('/quan-an?district=hoan-kiem')).toBe('/quan-an?district=hoan-kiem');
    });

    it.each([[undefined], [''], ['https://evil.example'], ['//evil.example'], ['/\\evil.example']])(
        'falls back home for %s',
        (value) => {
            expect(authNextPath(value)).toBe('/');
        },
    );

    it('never points back at the auth pages', () => {
        expect(authNextPath('/dang-nhap')).toBe('/');
        expect(authNextPath('/dang-ky?next=/x')).toBe('/');
        expect(authNextPath('/dang-nhap-moi')).toBe('/dang-nhap-moi');
    });

    it('uses the first value of a repeated parameter', () => {
        expect(authNextPath(['/cam-nang', '/x'])).toBe('/cam-nang');
    });
});

describe('withNext', () => {
    it('adds an encoded next only when it is not home', () => {
        expect(withNext('/dang-ky', '/')).toBe('/dang-ky');
        expect(withNext('/dang-ky', '/quan-an?q=phở')).toBe('/dang-ky?next=%2Fquan-an%3Fq%3Dph%E1%BB%9F');
    });
});

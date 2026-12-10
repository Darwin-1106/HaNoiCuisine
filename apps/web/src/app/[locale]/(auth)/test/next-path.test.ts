// Next-path helper tests: safe same-origin targets that never loop back to the auth pages, and switch links
import { describe, expect, it } from 'vitest';
import { authNextPath, homePath, withNext } from '../_lib/next-path';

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

    it('keeps the English prefix of a safe next path', () => {
        expect(authNextPath('/en/quan-an?district=hoan-kiem')).toBe('/en/quan-an?district=hoan-kiem');
        expect(authNextPath('/en')).toBe('/en');
    });

    it('never points back at the English auth pages either', () => {
        expect(authNextPath('/en/dang-nhap')).toBe('/');
        expect(authNextPath('/en/dang-ky?next=/x')).toBe('/');
        expect(authNextPath('/vi/dang-nhap')).toBe('/');
        expect(authNextPath('/en/dang-nhap-moi')).toBe('/en/dang-nhap-moi');
    });

    it('falls back to the given locale home for unsafe or auth targets', () => {
        expect(authNextPath(undefined, '/en')).toBe('/en');
        expect(authNextPath('//evil.example', '/en')).toBe('/en');
        expect(authNextPath('/en/dang-nhap', '/en')).toBe('/en');
        expect(authNextPath('/en/quan-an', '/en')).toBe('/en/quan-an');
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

    it('treats the English home as home when it is given', () => {
        expect(withNext('/dang-ky', '/en', '/en')).toBe('/dang-ky');
        expect(withNext('/dang-ky', '/en/quan-an', '/en')).toBe('/dang-ky?next=%2Fen%2Fquan-an');
    });
});

describe('homePath', () => {
    it('is / in Vietnamese and /en in English', () => {
        expect(homePath('vi')).toBe('/');
        expect(homePath('en')).toBe('/en');
    });
});

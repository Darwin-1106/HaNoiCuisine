// safeNextPath tests: only same-origin relative paths survive, everything else falls back
import { describe, expect, it } from 'vitest';
import { safeNextPath } from '../safe-path';

describe('safeNextPath', () => {
    it.each([
        ['/', '/'],
        ['/quan-an', '/quan-an'],
        ['/quan-an?district=hoan-kiem&page=2', '/quan-an?district=hoan-kiem&page=2'],
        ['/mon-an/pho-bo#cong-thuc', '/mon-an/pho-bo#cong-thuc'],
        ['/a/../ca-nhan', '/ca-nhan'],
        ['/en/quan-an?page=2', '/en/quan-an?page=2'],
        ['/en', '/en'],
    ])('keeps %s as %s', (value, expected) => {
        expect(safeNextPath(value)).toBe(expected);
    });

    it.each([
        '/en\\evil.example',
        '//evil.example',
        '/\\evil.example',
        '\\\\evil.example',
        '/foo\\bar',
        'http://evil.example',
        'https://evil.example/quan-an',
        'javascript:alert(1)',
        'data:text/html,x',
        'quan-an',
        '',
        ' /quan-an',
    ])('rejects %j', (value) => {
        expect(safeNextPath(value)).toBe('/');
    });

    it.each([
        '/a/..//evil.example',
        '/.//evil.example',
        '/quan-an/../..//evil.example?x=1',
        '/en/..//evil.example',
        '/en/../..//evil.example',
    ])('rejects %j, which dot segments would normalize to a protocol-relative path', (value) => {
        expect(safeNextPath(value)).toBe('/');
    });

    it.each([undefined, null])('returns the fallback for %s', (value) => {
        expect(safeNextPath(value)).toBe('/');
    });

    it('uses a custom fallback', () => {
        expect(safeNextPath('//evil.example', '/ca-nhan')).toBe('/ca-nhan');
    });

    it('uses only the first array value', () => {
        expect(safeNextPath(['/ca-nhan', '//evil.example'])).toBe('/ca-nhan');
        expect(safeNextPath(['//evil.example', '/ca-nhan'])).toBe('/');
        expect(safeNextPath([])).toBe('/');
    });

    it.each(['/\t/evil.example//attacker.test', '/\n/evil.example//x', '/\r/evil.example//x?y=1'])(
        'falls back when control characters turn %j into another host',
        (value) => {
            expect(safeNextPath(value)).toBe('/');
        },
    );

    it.each(['/\t/evil.example', '/\n/evil.example', '/\r/evil.example'])(
        'never returns a protocol-relative path for %j',
        (value) => {
            const result = safeNextPath(value);

            expect(result.startsWith('/')).toBe(true);
            expect(result.startsWith('//')).toBe(false);
            expect(new URL(result, 'https://hanoicuisine.test').origin).toBe('https://hanoicuisine.test');
        },
    );
});

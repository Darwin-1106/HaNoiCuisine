// Locale path tests: prefixes for English only, home without a trailing slash, and stripping known locale segments
import { describe, expect, it } from 'vitest';
import { localizedPath, stripLocalePrefix } from '../paths';

describe('localizedPath', () => {
    it.each([
        ['/', 'vi', '/'],
        ['/quan-an', 'vi', '/quan-an'],
        ['/', 'en', '/en'],
        ['/?q=pho', 'en', '/en?q=pho'],
        ['/quan-an', 'en', '/en/quan-an'],
        ['/quan-an/pho-thin?page=2', 'en', '/en/quan-an/pho-thin?page=2'],
    ] as const)('maps %s in %s to %s', (path, locale, expected) => {
        expect(localizedPath(path, locale)).toBe(expected);
    });
});

describe('stripLocalePrefix', () => {
    it.each([
        ['/en', '/'],
        ['/en/', '/'],
        ['/en/dang-nhap', '/dang-nhap'],
        ['/en?next=x', '/?next=x'],
        ['/vi/quan-an', '/quan-an'],
        ['/quan-an', '/quan-an'],
        ['/english', '/english'],
        ['/', '/'],
    ])('turns %s into %s', (path, expected) => {
        expect(stripLocalePrefix(path)).toBe(expected);
    });
});

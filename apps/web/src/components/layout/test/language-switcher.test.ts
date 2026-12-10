// Language switcher query tests: the query is copied as is, and on auth pages a safe ?next= follows the target locale
import { describe, expect, it } from 'vitest';
import { searchForLocale } from '../language-switcher';

describe('searchForLocale', () => {
    it('copies the query unchanged unless asked to localize next', () => {
        expect(searchForLocale('?next=%2Fen%2Fquan-an&page=2', 'vi', false)).toBe('?next=%2Fen%2Fquan-an&page=2');
        expect(searchForLocale('', 'en', true)).toBe('');
        expect(searchForLocale('?page=2', 'en', true)).toBe('?page=2');
    });

    it('moves a safe next path to the target locale and keeps the other parameters', () => {
        expect(searchForLocale('?next=%2Fen%2Fquan-an%3Fpage%3D2', 'vi', true)).toBe('?next=%2Fquan-an%3Fpage%3D2');
        expect(searchForLocale('?next=%2Fquan-an&x=1', 'en', true)).toBe('?next=%2Fen%2Fquan-an&x=1');
        expect(searchForLocale('?next=%2Fen', 'vi', true)).toBe('?next=%2F');
        expect(searchForLocale('?next=%2F', 'en', true)).toBe('?next=%2Fen');
    });

    it('leaves an unsafe next untouched so the auth page can reject it', () => {
        expect(searchForLocale('?next=%2F%2Fevil.example', 'en', true)).toBe('?next=%2F%2Fevil.example');
        expect(searchForLocale('?next=https%3A%2F%2Fevil.example', 'en', true)).toBe(
            '?next=https%3A%2F%2Fevil.example',
        );
    });
});

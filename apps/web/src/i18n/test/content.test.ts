// Content language tests: database text is Vietnamese, so only non-Vietnamese pages mark it with lang="vi"
import { describe, expect, it } from 'vitest';
import { CONTENT_LOCALE, contentLang } from '../content';

describe('contentLang', () => {
    it('marks Vietnamese content on English pages and leaves Vietnamese pages alone', () => {
        expect(CONTENT_LOCALE).toBe('vi');
        expect(contentLang('en')).toBe('vi');
        expect(contentLang('vi')).toBeUndefined();
    });
});

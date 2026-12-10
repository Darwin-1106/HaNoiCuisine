// resolveLocale tests: known locales pass and are registered for the request, unknown ones fall back to Vietnamese
import { getLocale } from 'next-intl/server';
import { describe, expect, it } from 'vitest';
import { resolveLocale } from '../locale';

describe('resolveLocale', () => {
    it('returns English and registers it for the request', async () => {
        await expect(resolveLocale(Promise.resolve({ locale: 'en' }))).resolves.toBe('en');
        await expect(getLocale()).resolves.toBe('en');
    });

    it('falls back to Vietnamese for an unknown locale', async () => {
        await expect(resolveLocale(Promise.resolve({ locale: 'fr' }))).resolves.toBe('vi');
        await expect(getLocale()).resolves.toBe('vi');
    });
});

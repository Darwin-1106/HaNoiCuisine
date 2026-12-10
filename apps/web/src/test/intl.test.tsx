// Test i18n harness tests: a missing or misspelled key throws instead of rendering the fallback key
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from './intl';

function Missing() {
    const t = useTranslations('common.pagination');
    return <p>{t('nope' as never)}</p>;
}

describe('test i18n harness', () => {
    it('throws on a missing key in client and RSC trees', () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);

        expect(() => renderWithIntl(<Missing />)).toThrow(/MISSING_MESSAGE/);
        expect(() => renderWithIntl(<Missing />, { locale: 'en' })).toThrow(/MISSING_MESSAGE/);
    });

    it('throws on a missing key from the next-intl/server double', async () => {
        const t = await getTranslations('common.pagination');

        expect(t('next')).toBe('Sau');
        expect(() => t('nope' as never)).toThrow(/MISSING_MESSAGE/);
    });
});

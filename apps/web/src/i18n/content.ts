// Language of database content: always Vietnamese, so other locales mark it with lang="vi"
import type { Locale } from 'next-intl';

export const CONTENT_LOCALE: Locale = 'vi';

export function contentLang(locale: Locale): Locale | undefined {
    return locale === CONTENT_LOCALE ? undefined : CONTENT_LOCALE;
}

// Real message catalogues loaded once for tests, keyed by locale
import type { Locale } from 'next-intl';
import { messageLoaders, type Messages } from '@/i18n/messages';

export const testMessages: Record<Locale, Messages> = {
    vi: await messageLoaders.vi(),
    en: await messageLoaders.en(),
};

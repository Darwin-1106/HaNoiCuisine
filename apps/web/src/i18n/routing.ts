// Locale routing: Vietnamese at unprefixed URLs, English under /en, no detection and no locale cookie
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
    locales: ['vi', 'en'],
    defaultLocale: 'vi',
    localePrefix: 'as-needed',
    localeDetection: false,
    localeCookie: false,
});

export type AppLocale = (typeof routing.locales)[number];

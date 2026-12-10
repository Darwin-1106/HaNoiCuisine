// Test double for next-intl/server: real messages through createTranslator that throws on missing keys, locale set by tests
import { createFormatter, createTranslator, type Locale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { TIME_ZONE } from '@/lib/format';
import { testMessages } from './messages';

let currentLocale: Locale = routing.defaultLocale;

type TranslationsArg = string | { locale?: Locale; namespace?: string } | undefined;

export function setServerLocale(locale: Locale): void {
    currentLocale = locale;
}

export function resetServerLocale(): void {
    currentLocale = routing.defaultLocale;
}

export function setRequestLocale(locale: Locale): void {
    currentLocale = locale;
}

export async function getLocale(): Promise<Locale> {
    return currentLocale;
}

export async function getMessages(options?: { locale?: Locale }) {
    return testMessages[options?.locale ?? currentLocale];
}

export async function getTimeZone(): Promise<string> {
    return TIME_ZONE;
}

export async function getNow(): Promise<Date> {
    return new Date();
}

export async function getFormatter(options?: { locale?: Locale }) {
    return createFormatter({ locale: options?.locale ?? currentLocale, timeZone: TIME_ZONE });
}

export async function getTranslations(arg?: TranslationsArg) {
    const options = typeof arg === 'string' ? { namespace: arg } : (arg ?? {});
    const locale = options.locale ?? currentLocale;
    return createTranslator({
        locale,
        messages: testMessages[locale],
        namespace: options.namespace as never,
        timeZone: TIME_ZONE,
        onError: (error) => {
            throw error;
        },
    });
}

export function getRequestConfig<T>(factory: T): T {
    return factory;
}

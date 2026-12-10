// Page locale from the [locale] route params: checked against the routing config and registered for the request
import { hasLocale, type Locale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { routing } from './routing';

export type LocaleParams = Promise<{ locale: string }>;

export async function resolveLocale(params: LocaleParams): Promise<Locale> {
    const { locale } = await params;
    const resolved = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
    setRequestLocale(resolved);
    return resolved;
}

// Path helpers for locale prefixes: add the prefix a locale needs, or strip a leading locale segment from a path
import { hasLocale, type Locale } from 'next-intl';
import { routing } from './routing';

export function localizedPath(path: string, locale: Locale): string {
    if (locale === routing.defaultLocale) {
        return path;
    }
    return /^\/(?:[?#]|$)/.test(path) ? `/${locale}${path.slice(1)}` : `/${locale}${path}`;
}

export function stripLocalePrefix(path: string): string {
    const segment = /^\/([^/?#]+)(?=$|[/?#])/.exec(path)?.[1];
    if (!segment || !hasLocale(routing.locales, segment)) {
        return path;
    }
    const rest = path.slice(segment.length + 1);
    return rest.startsWith('/') ? rest : `/${rest}`;
}

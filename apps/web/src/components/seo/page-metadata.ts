// Page metadata builder: title and description, canonical URL in the page locale, hreflang alternates and Open Graph
import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { localizedPath } from '@/i18n/paths';
import { routing } from '@/i18n/routing';
import { absoluteUrl } from '@/lib/site-url';
import { httpsImage } from './structured-data';

export const SITE_NAME = 'HaNoiCuisine';

export const OPEN_GRAPH_LOCALES: Record<Locale, string> = { vi: 'vi_VN', en: 'en_GB' };

export type PageMetadataInput = {
    title: string;
    description: string;
    path: string;
    locale: Locale;
    type?: 'website' | 'article';
    image?: string | null;
    publishedTime?: string;
    noindex?: boolean;
};

export const NOINDEX: Metadata['robots'] = { index: false, follow: true };

export function localeAlternates(path: string): Record<string, string> {
    const languages: Record<string, string> = {};
    for (const locale of routing.locales) {
        languages[locale] = absoluteUrl(localizedPath(path, locale));
    }
    languages['x-default'] = absoluteUrl(localizedPath(path, routing.defaultLocale));
    return languages;
}

export function pageMetadata(input: PageMetadataInput): Metadata {
    const url = absoluteUrl(localizedPath(input.path, input.locale));
    const image = httpsImage(input.image);
    const shared = {
        title: input.title,
        description: input.description,
        url,
        siteName: SITE_NAME,
        locale: OPEN_GRAPH_LOCALES[input.locale],
        alternateLocale: routing.locales
            .filter((locale) => locale !== input.locale)
            .map((locale) => OPEN_GRAPH_LOCALES[locale]),
        ...(image ? { images: [{ url: image }] } : {}),
    };
    return {
        title: input.title,
        description: input.description,
        alternates: { canonical: url, languages: localeAlternates(input.path) },
        openGraph:
            input.type === 'article'
                ? { ...shared, type: 'article', ...(input.publishedTime ? { publishedTime: input.publishedTime } : {}) }
                : { ...shared, type: 'website' },
        ...(input.noindex ? { robots: NOINDEX } : {}),
    };
}

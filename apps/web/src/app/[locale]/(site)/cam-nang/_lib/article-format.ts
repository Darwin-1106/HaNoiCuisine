// Cẩm nang helpers: article links, short dates, reading time and safe Markdown link targets
import type { Locale } from 'next-intl';
import { localizedPath, stripLocalePrefix } from '@/i18n/paths';
import { INTL_LOCALES, TIME_ZONE } from '@/lib/format';

const WORDS_PER_MINUTE = 220;

export function articleHref(slug: string): string {
    return `/cam-nang/${encodeURIComponent(slug)}`;
}

export function formatShortDate(iso: string, locale: Locale): string {
    return new Intl.DateTimeFormat(INTL_LOCALES[locale], {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: TIME_ZONE,
    }).format(new Date(iso));
}

export function readingMinutes(markdown: string): number {
    const words = markdown
        .replace(/[#>*_`~|[\]()-]+/g, ' ')
        .split(/\s+/)
        .filter(Boolean).length;
    return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

export type SafeLink = { href: string; external: boolean };

const UNLOCALIZED_PATH = /^\/(?:admin|api)(?:$|[/?#])/;

export function localizeSiteLink(link: SafeLink, locale: Locale): string {
    if (link.external || !link.href.startsWith('/')) {
        return link.href;
    }
    const path = stripLocalePrefix(link.href);
    return UNLOCALIZED_PATH.test(path) ? path : localizedPath(path, locale);
}

export function toSafeLink(href: string | null | undefined): SafeLink | null {
    const value = href?.trim();
    if (!value) {
        return null;
    }
    if (value.startsWith('#')) {
        return { href: value, external: false };
    }
    if (value.startsWith('/')) {
        return value.startsWith('//') || value.includes('\\') ? null : { href: value, external: false };
    }
    let url: URL;
    try {
        url = new URL(value);
    } catch {
        return null;
    }
    if (url.protocol === 'http:' || url.protocol === 'https:') {
        return { href: url.href, external: true };
    }
    if (url.protocol === 'mailto:') {
        return { href: url.href, external: false };
    }
    return null;
}

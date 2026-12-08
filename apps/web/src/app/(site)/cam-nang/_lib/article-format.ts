// Cẩm nang helpers: article links, short dates, reading time and safe Markdown link targets
const WORDS_PER_MINUTE = 220;

export function articleHref(slug: string): string {
    return `/cam-nang/${encodeURIComponent(slug)}`;
}

export function formatShortDate(iso: string): string {
    return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'Asia/Ho_Chi_Minh',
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

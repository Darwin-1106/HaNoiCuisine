// Where to send a reader after signing in: a safe same-origin path that never points back at the auth pages in any locale
import type { Locale } from 'next-intl';
import { localizedPath, stripLocalePrefix } from '@/i18n/paths';
import { safeNextPath } from '@/lib/safe-path';

const AUTH_PATHS = ['/dang-nhap', '/dang-ky'];

export function homePath(locale: Locale): string {
    return localizedPath('/', locale);
}

export function authNextPath(value: string | string[] | undefined | null, fallback = '/'): string {
    const path = safeNextPath(value, fallback);
    const pathname = stripLocalePrefix(path.split(/[?#]/)[0]);
    return AUTH_PATHS.some((auth) => pathname === auth || pathname.startsWith(`${auth}/`)) ? fallback : path;
}

export function withNext(href: string, next: string, home = '/'): string {
    return next === home ? href : `${href}?next=${encodeURIComponent(next)}`;
}

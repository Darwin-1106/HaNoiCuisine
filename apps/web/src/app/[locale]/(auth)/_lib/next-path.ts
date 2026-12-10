// Where to send a reader after signing in: a safe same-origin path that never points back at the auth pages
import { safeNextPath } from '@/lib/safe-path';

const AUTH_PATHS = ['/dang-nhap', '/dang-ky'];

export function authNextPath(value: string | string[] | undefined | null): string {
    const path = safeNextPath(value);
    const pathname = path.split(/[?#]/)[0];
    return AUTH_PATHS.some((auth) => pathname === auth || pathname.startsWith(`${auth}/`)) ? '/' : path;
}

export function withNext(href: string, next: string): string {
    return next === '/' ? href : `${href}?next=${encodeURIComponent(next)}`;
}

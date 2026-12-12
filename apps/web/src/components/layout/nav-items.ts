// Navigation entries shared by the site header, the menu drawer and the account menu, labelled by message keys
import type { Locale } from 'next-intl';
import { localizedPath } from '@/i18n/paths';
import type { PublicUser } from '@/lib/api/types';
import { safeNextPath } from '@/lib/safe-path';

export const navItems = [
    { href: '/', key: 'home' },
    { href: '/quan-an', key: 'restaurants' },
    { href: '/mon-theo-mua', key: 'seasonal' },
    { href: '/cong-thuc', key: 'recipes' },
    { href: '/cam-nang', key: 'guides' },
    { href: '/lo-trinh', key: 'itineraries' },
] as const;

export const searchItem = { href: '/tim-kiem', key: 'search' } as const;

export const signInItem = { href: '/dang-nhap', key: 'signIn' } as const;

export const favoritesItem = { href: '/yeu-thich', key: 'favorites' } as const;

export const adminItem = { href: '/admin', key: 'admin' } as const;

export type HeaderUser = Pick<PublicUser, 'name' | 'role'>;

export function isActive(pathname: string, href: string): boolean {
    if (href === '/') {
        return pathname === '/';
    }
    return pathname === href || pathname.startsWith(`${href}/`);
}

export function signInHref(pathname: string, locale: Locale, search = ''): string {
    if (pathname === '/' || pathname.startsWith(signInItem.href) || pathname.startsWith('/dang-ky')) {
        return signInItem.href;
    }
    const path = localizedPath(pathname, locale);
    const query = search && !search.startsWith('?') ? `?${search}` : search;
    return `${signInItem.href}?next=${encodeURIComponent(safeNextPath(`${path}${query}`, path))}`;
}

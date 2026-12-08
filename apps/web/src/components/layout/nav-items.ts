// Navigation entries shared by the site header, the menu drawer and the account menu
import type { PublicUser } from '@/lib/api/types';

export const navItems = [
    { href: '/', label: 'Trang chủ' },
    { href: '/quan-an', label: 'Quán ăn' },
    { href: '/mon-theo-mua', label: 'Món theo mùa' },
    { href: '/cong-thuc', label: 'Công thức' },
    { href: '/cam-nang', label: 'Cẩm nang' },
    { href: '/lo-trinh', label: 'Lộ trình 1 ngày' },
] as const;

export const searchItem = { href: '/tim-kiem', label: 'Tìm kiếm' } as const;

export const signInItem = { href: '/dang-nhap', label: 'Đăng nhập' } as const;

export const favoritesItem = { href: '/yeu-thich', label: 'Yêu thích' } as const;

export const adminItem = { href: '/admin', label: 'Quản trị' } as const;

export type HeaderUser = Pick<PublicUser, 'name' | 'role'>;

export function isActive(pathname: string, href: string): boolean {
    if (href === '/') {
        return pathname === '/';
    }
    return pathname === href || pathname.startsWith(`${href}/`);
}

export function signInHref(pathname: string): string {
    if (pathname === '/' || pathname.startsWith(signInItem.href) || pathname.startsWith('/dang-ky')) {
        return signInItem.href;
    }
    return `${signInItem.href}?next=${encodeURIComponent(pathname)}`;
}

// Admin navigation: every admin area with its Vietnamese URL, label and icon, plus breadcrumb labels
import type { AdminIconName } from './icons';

export type AdminNavItem = { href: string; label: string; icon: AdminIconName };

export const adminNavItems: AdminNavItem[] = [
    { href: '/admin', label: 'Tổng quan', icon: 'dashboard' },
    { href: '/admin/quan-an', label: 'Quán ăn', icon: 'store' },
    { href: '/admin/mon-an', label: 'Món ăn', icon: 'utensils' },
    { href: '/admin/cong-thuc', label: 'Công thức', icon: 'book' },
    { href: '/admin/bai-viet', label: 'Bài viết', icon: 'file' },
    { href: '/admin/lo-trinh', label: 'Lộ trình', icon: 'route' },
    { href: '/admin/danh-gia', label: 'Đánh giá', icon: 'message' },
    { href: '/admin/quan', label: 'Quận', icon: 'map' },
    { href: '/admin/tag', label: 'Tag', icon: 'tag' },
    { href: '/admin/mua', label: 'Mùa', icon: 'leaf' },
    { href: '/admin/nguoi-dung', label: 'Người dùng', icon: 'users' },
];

export function isNavItemActive(pathname: string, href: string): boolean {
    if (href === '/admin') {
        return pathname === '/admin';
    }
    return pathname === href || pathname.startsWith(`${href}/`);
}

export function adminBreadcrumb(pathname: string): string[] {
    const segments = pathname.split('/').filter(Boolean);
    if (segments[0] !== 'admin') {
        return ['Quản trị'];
    }
    if (segments.length === 1) {
        return ['Quản trị', 'Tổng quan'];
    }
    const area = adminNavItems.find((item) => item.href === `/admin/${segments[1]}`);
    const trail = ['Quản trị', area ? area.label : 'Trang'];
    const action = segments[2];
    if (action === 'moi') {
        trail.push('Thêm mới');
    } else if (action && /^[1-9][0-9]*$/.test(action)) {
        trail.push('Sửa');
    }
    return trail;
}

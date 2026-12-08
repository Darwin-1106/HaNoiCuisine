// Admin helper tests: slugs, nullable text, integer parsing, changed-field diffs, dates, initials and nav state
import { describe, expect, it } from 'vitest';
import { changedFields, isSlug, localizeFieldErrors, parseInteger, slugify, toNullable } from '../form-utils';
import { formatShortDate, initials, rangeSummary } from '../format';
import { adminMetadata } from '../metadata';
import { adminBreadcrumb, adminNavItems, isNavItemActive } from '../nav-items';

describe('slugify and isSlug', () => {
    it('strips Vietnamese diacritics, đ and punctuation into a valid slug', () => {
        expect(slugify('Phở Thìn Lò Đúc')).toBe('pho-thin-lo-duc');
        expect(slugify('  Bún chả -- Hương Liên!  ')).toBe('bun-cha-huong-lien');
        expect(slugify('Đặc sản đường phố')).toBe('dac-san-duong-pho');
        expect(slugify('Ăn tối mùa đông', 9)).toBe('an-toi-mu');
        expect(slugify('ab cd', 3)).toBe('ab');
    });

    it('accepts only lowercase ASCII slugs within the length', () => {
        expect(isSlug('pho-bo')).toBe(true);
        expect(isSlug('1-ngay-an-gi')).toBe(true);
        for (const bad of ['Pho', 'phở', '-pho', 'pho-', 'pho--bo', 'pho bo', '']) {
            expect(isSlug(bad)).toBe(false);
        }
        expect(isSlug('a'.repeat(51), 50)).toBe(false);
    });
});

describe('toNullable and parseInteger', () => {
    it('turns blank text into null and trims the rest', () => {
        expect(toNullable('   ')).toBeNull();
        expect(toNullable('  6:00 – 10:30 ')).toBe('6:00 – 10:30');
    });

    it('parses integers within range, null for blank, invalid otherwise', () => {
        expect(parseInteger(' 50000 ', 0, 2_147_483_647)).toBe(50_000);
        expect(parseInteger('', 0, 10)).toBeNull();
        expect(parseInteger('0', 0, 10)).toBe(0);
        for (const bad of ['1.5', 'abc', '11', '-1', '1e3']) {
            expect(parseInteger(bad, 0, 10)).toBe('invalid');
        }
    });
});

describe('changedFields', () => {
    it('returns only fields whose value changed, including arrays and nulls', () => {
        const initial = { name: 'Phở', phone: null as string | null, steps: ['a', 'b'], servings: 2 };
        const current = { name: 'Phở', phone: '0901' as string | null, steps: ['a', 'c'], servings: 2 };
        expect(changedFields(initial, current)).toEqual({ phone: '0901', steps: ['a', 'c'] });
        expect(changedFields(initial, { ...initial })).toEqual({});
    });
});

describe('localizeFieldErrors', () => {
    it('prefers Vietnamese API messages, then the provided message, then a generic one', () => {
        expect(
            localizeFieldErrors(
                {
                    stops: ['Điểm dừng cần có nhà hàng hoặc món ăn'],
                    slug: ['Invalid string'],
                    note: ['Too big'],
                    x: [],
                },
                { slug: 'Slug không hợp lệ.' },
            ),
        ).toEqual({
            stops: 'Điểm dừng cần có nhà hàng hoặc món ăn',
            slug: 'Slug không hợp lệ.',
            note: 'Giá trị không hợp lệ.',
        });
    });
});

describe('format helpers', () => {
    it('formats dates as dd/mm/yyyy in Hà Nội time', () => {
        expect(formatShortDate('2026-11-14T03:00:00.000Z')).toBe('14/11/2026');
        expect(formatShortDate('2026-11-30T18:30:00.000Z')).toBe('01/12/2026');
        expect(formatShortDate('not a date')).toBe('—');
    });

    it('derives initials from the first and last words', () => {
        expect(initials('Lan Minh')).toBe('LM');
        expect(initials('Nguyễn Văn Ánh')).toBe('NÁ');
        expect(initials('admin')).toBe('AD');
        expect(initials('   ')).toBe('?');
    });

    it('summarises the visible range', () => {
        expect(rangeSummary(1, 20, 6, 6, 'quán')).toBe('Hiển thị 1–6 trong 6 quán');
        expect(rangeSummary(3, 20, 5, 45, 'đánh giá')).toBe('Hiển thị 41–45 trong 45 đánh giá');
        expect(rangeSummary(1, 20, 0, 0, 'món')).toBe('Không có món nào ở trang này · tổng 0');
    });
});

describe('admin metadata and navigation', () => {
    it('suffixes titles and blocks indexing', () => {
        expect(adminMetadata('Quán ăn', 'Mô tả')).toEqual({
            title: 'Quán ăn – Quản trị',
            description: 'Mô tả',
            robots: { index: false, follow: false },
        });
    });

    it('lists every admin area with its Vietnamese URL', () => {
        expect(adminNavItems.map((item) => item.href)).toEqual([
            '/admin',
            '/admin/quan-an',
            '/admin/mon-an',
            '/admin/cong-thuc',
            '/admin/bai-viet',
            '/admin/lo-trinh',
            '/admin/danh-gia',
            '/admin/quan',
            '/admin/tag',
            '/admin/mua',
            '/admin/nguoi-dung',
        ]);
    });

    it('marks the dashboard active only on /admin and areas on their subpages', () => {
        expect(isNavItemActive('/admin', '/admin')).toBe(true);
        expect(isNavItemActive('/admin/quan-an', '/admin')).toBe(false);
        expect(isNavItemActive('/admin/quan-an/12', '/admin/quan-an')).toBe(true);
        expect(isNavItemActive('/admin/quan', '/admin/quan-an')).toBe(false);
        expect(isNavItemActive('/admin/quan-an', '/admin/quan')).toBe(false);
    });

    it('builds breadcrumbs for list, create and edit pages', () => {
        expect(adminBreadcrumb('/admin')).toEqual(['Quản trị', 'Tổng quan']);
        expect(adminBreadcrumb('/admin/quan-an')).toEqual(['Quản trị', 'Quán ăn']);
        expect(adminBreadcrumb('/admin/mon-an/moi')).toEqual(['Quản trị', 'Món ăn', 'Thêm mới']);
        expect(adminBreadcrumb('/admin/cong-thuc/7')).toEqual(['Quản trị', 'Công thức', 'Sửa']);
        expect(adminBreadcrumb('/admin/khong-co')).toEqual(['Quản trị', 'Trang']);
    });
});

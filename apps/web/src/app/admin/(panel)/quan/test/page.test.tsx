// Admin districts tests: read-only rows with public links, no edit controls, empty state and sign-in redirect
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as admin from '@/lib/api/admin';
import AdminDistrictsPage, { dynamic, metadata } from '../page';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return { adminSignInPath: actual.adminSignInPath, orSignIn: actual.orSignIn, getAdminDistricts: vi.fn() };
});

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
}));

beforeEach(() => {
    vi.mocked(admin.getAdminDistricts).mockResolvedValue([
        { id: 3, name: 'Ba Đình', slug: 'ba-dinh' },
        { id: 1, name: 'Hoàn Kiếm', slug: 'hoan-kiem' },
    ]);
});

describe('AdminDistrictsPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Quận – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('renders each district with its slug and a link to its public restaurants', async () => {
        render(await AdminDistrictsPage());

        expect(screen.getByRole('heading', { level: 1, name: 'Quận' })).toBeInTheDocument();
        const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
        expect(rows).toHaveLength(2);
        expect(within(rows[1]).getByText('Hoàn Kiếm')).toBeInTheDocument();
        expect(within(rows[1]).getByText('hoan-kiem')).toBeInTheDocument();
        expect(within(rows[1]).getByRole('link', { name: 'Xem quán ở Hoàn Kiếm' })).toHaveAttribute(
            'href',
            '/quan-an?district=hoan-kiem',
        );
    });

    it('is read-only: no form, no edit or delete buttons', async () => {
        render(await AdminDistrictsPage());

        expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('Danh sách quận cố định, chỉ xem.');
    });

    it('shows the empty state', async () => {
        vi.mocked(admin.getAdminDistricts).mockResolvedValue([]);
        render(await AdminDistrictsPage());

        expect(screen.getByText('Chưa có quận nào.')).toBeInTheDocument();
    });

    it('redirects to sign-in when the session expired', async () => {
        vi.mocked(admin.getAdminDistricts).mockResolvedValue(null);

        await expect(AdminDistrictsPage()).rejects.toThrow('NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Fquan');
    });
});

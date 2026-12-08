// Admin seasons tests: rows with dish counts, edit selection via sua, empty state and sign-in redirect
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as admin from '@/lib/api/admin';
import type { AdminSeasonListItem } from '@/lib/api/admin-types';
import AdminSeasonsPage, { dynamic, metadata } from '../page';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return { adminSignInPath: actual.adminSignInPath, orSignIn: actual.orSignIn, getAdminSeasons: vi.fn() };
});

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
    useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const seasons: AdminSeasonListItem[] = [
    { id: 1, name: 'Xuân', slug: 'xuan', dishCount: 1 },
    { id: 4, name: 'Đông', slug: 'dong', dishCount: 3 },
];

function renderPage(searchParams: Record<string, string | string[]> = {}) {
    return AdminSeasonsPage({ searchParams: Promise.resolve(searchParams) });
}

beforeEach(() => {
    vi.mocked(admin.getAdminSeasons).mockResolvedValue(seasons);
});

describe('AdminSeasonsPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Mùa – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('renders one row per season with slug, dish count and an edit link', async () => {
        render(await renderPage());

        expect(admin.getAdminSeasons).toHaveBeenCalledWith();
        const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
        expect(rows).toHaveLength(2);
        expect(within(rows[1]).getByText('Đông')).toBeInTheDocument();
        expect(within(rows[1]).getByText('dong')).toBeInTheDocument();
        expect(within(rows[1]).getByText('3 món')).toBeInTheDocument();
        expect(within(rows[1]).getByRole('link', { name: 'Sửa mùa Đông' })).toHaveAttribute('href', '/admin/mua?sua=4');
        expect(screen.getByRole('heading', { name: 'Thêm mùa' })).toBeInTheDocument();
    });

    it('loads the selected season into the form', async () => {
        render(await renderPage({ sua: '4' }));

        expect(screen.getByRole('heading', { name: 'Sửa mùa' })).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Tên mùa' })).toHaveValue('Đông');
        expect(screen.getByRole('link', { name: 'Huỷ sửa' })).toHaveAttribute('href', '/admin/mua');
    });

    it('ignores an invalid or unknown sua value', async () => {
        for (const bad of ['abc', '0', '-4', '99']) {
            const view = render(await renderPage({ sua: bad }));
            expect(screen.getByRole('heading', { name: 'Thêm mùa' })).toBeInTheDocument();
            view.unmount();
        }
    });

    it('shows the empty state', async () => {
        vi.mocked(admin.getAdminSeasons).mockResolvedValue([]);
        render(await renderPage());

        expect(screen.getByText('Chưa có mùa nào. Thêm mùa đầu tiên ở khung bên cạnh.')).toBeInTheDocument();
    });

    it('redirects to sign-in when the session expired', async () => {
        vi.mocked(admin.getAdminSeasons).mockResolvedValue(null);

        await expect(renderPage({ sua: '4' })).rejects.toThrow(
            'NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Fmua%3Fsua%3D4',
        );
    });
});

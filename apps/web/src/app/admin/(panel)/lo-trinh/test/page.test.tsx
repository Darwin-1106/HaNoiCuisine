// Itineraries list tests: search and paging passed to the API, rows, empty and past-end states, sign-in redirect
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as admin from '@/lib/api/admin';
import { page } from '@/test/fixtures';
import AdminItinerariesPage, { dynamic, metadata } from '../page';
import { oneDayListItem } from './fixtures';

vi.mock('@/lib/api/admin', async () => {
    const actual = await vi.importActual<typeof import('@/lib/api/admin')>('@/lib/api/admin');
    return { adminSignInPath: actual.adminSignInPath, orSignIn: actual.orSignIn, getAdminItineraries: vi.fn() };
});

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
}));

const morning = { id: 2, title: 'Sáng phố cổ', slug: 'sang-pho-co', stopCount: 0 };

function renderPage(searchParams: Record<string, string | string[]> = {}) {
    return AdminItinerariesPage({ searchParams: Promise.resolve(searchParams) });
}

beforeEach(() => {
    vi.mocked(admin.getAdminItineraries).mockResolvedValue(page([oneDayListItem, morning], { total: 2, limit: 20 }));
});

describe('AdminItinerariesPage', () => {
    it('is dynamic and not indexed', () => {
        expect(dynamic).toBe('force-dynamic');
        expect(metadata.title).toBe('Lộ trình – Quản trị');
        expect(metadata.robots).toEqual({ index: false, follow: false });
    });

    it('passes the trimmed search and a valid page to the API, ignoring invalid values', async () => {
        await renderPage();
        await renderPage({ q: '  phố cổ ', page: '2' });
        await renderPage({ q: '   ', page: '0' });
        await renderPage({ q: ['ăn', 'tối'], page: 'abc' });

        expect(vi.mocked(admin.getAdminItineraries).mock.calls.map((call) => call[0])).toEqual([
            { q: undefined, page: 1, limit: 20 },
            { q: 'phố cổ', page: 2, limit: 20 },
            { q: undefined, page: 1, limit: 20 },
            { q: 'ăn', page: 1, limit: 20 },
        ]);
    });

    it('renders a row per itinerary with edit links, public path and stop count', async () => {
        render(await renderPage());

        expect(screen.getByRole('heading', { level: 1, name: 'Lộ trình' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Tạo lộ trình' })).toHaveAttribute('href', '/admin/lo-trinh/moi');
        const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
        expect(rows).toHaveLength(2);
        expect(within(rows[0]).getByRole('link', { name: '1 ngày ăn gì ở Hà Nội' })).toHaveAttribute(
            'href',
            '/admin/lo-trinh/1',
        );
        expect(within(rows[0]).getByText('/lo-trinh/1-ngay-an-gi-o-ha-noi')).toBeInTheDocument();
        expect(within(rows[0]).getByText('4 điểm')).toBeInTheDocument();
        expect(within(rows[0]).getByRole('link', { name: 'Sửa lộ trình 1 ngày ăn gì ở Hà Nội' })).toHaveAttribute(
            'href',
            '/admin/lo-trinh/1',
        );
        expect(within(rows[1]).getByText('Chưa có điểm')).toBeInTheDocument();
        expect(screen.getByText('Hiển thị 1–2 trong 2 lộ trình')).toBeInTheDocument();
    });

    it('has a labelled search form that keeps the query and offers to clear it', async () => {
        render(await renderPage({ q: 'phố' }));

        const search = screen.getByRole('search');
        expect(search).toHaveAttribute('action', '/admin/lo-trinh');
        expect(within(search).getByRole('searchbox', { name: 'Tìm lộ trình theo tiêu đề' })).toHaveValue('phố');
        expect(within(search).getByRole('link', { name: 'Xoá tìm kiếm' })).toHaveAttribute('href', '/admin/lo-trinh');
    });

    it('keeps the search in pagination links', async () => {
        vi.mocked(admin.getAdminItineraries).mockResolvedValue(
            page([oneDayListItem], { total: 41, page: 2, limit: 20 }),
        );

        render(await renderPage({ q: 'phố', page: '2' }));

        const nav = screen.getByRole('navigation', { name: 'Phân trang' });
        expect(within(nav).getByRole('link', { name: 'Sau' })).toHaveAttribute(
            'href',
            '/admin/lo-trinh?q=ph%E1%BB%91&page=3',
        );
    });

    it('shows empty, no-match and past-end states', async () => {
        vi.mocked(admin.getAdminItineraries).mockResolvedValueOnce(page([], { total: 0, limit: 20 }));
        const first = render(await renderPage());
        expect(screen.getByText('Chưa có lộ trình nào.')).toBeInTheDocument();
        first.unmount();

        vi.mocked(admin.getAdminItineraries).mockResolvedValueOnce(page([], { total: 0, limit: 20 }));
        const second = render(await renderPage({ q: 'bún' }));
        expect(screen.getByText('Không có lộ trình nào khớp “bún”.')).toBeInTheDocument();
        second.unmount();

        vi.mocked(admin.getAdminItineraries).mockResolvedValueOnce(page([], { total: 3, page: 5, limit: 20 }));
        render(await renderPage({ q: 'bún', page: '5' }));
        expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute(
            'href',
            '/admin/lo-trinh?q=b%C3%BAn',
        );
    });

    it('redirects to sign-in with the current list path when the session expired', async () => {
        vi.mocked(admin.getAdminItineraries).mockResolvedValue(null);

        await expect(renderPage({ q: 'phố', page: '2' })).rejects.toThrow(
            `NEXT_REDIRECT /admin/dang-nhap?next=${encodeURIComponent('/admin/lo-trinh?q=ph%E1%BB%91&page=2')}`,
        );
    });
});

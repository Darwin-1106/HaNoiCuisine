// Favorites page tests: sign-in redirect, list with pagination, empty states, outage, noindex metadata and English UI
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGetAsUser } from '@/lib/api/server';
import type { FavoriteItem, Page, PublicUser } from '@/lib/api/types';
import { getCurrentUser } from '@/lib/auth';
import { renderWithIntl } from '@/test/intl';
import FavoritesPage, { generateMetadata } from '../page';

vi.mock('@/lib/api/server', () => ({ apiGetAsUser: vi.fn() }));
vi.mock('@/lib/auth', () => ({ getCurrentUser: vi.fn() }));
vi.mock('@/lib/api/client', () => ({ apiFetch: vi.fn() }));
vi.mock('next/navigation', () => ({
    redirect: vi.fn((url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    }),
    unstable_rethrow: vi.fn((error: unknown) => {
        if (error instanceof Error && error.message.startsWith('NEXT_')) {
            throw error;
        }
    }),
    useRouter: vi.fn(() => ({ refresh: vi.fn() })),
    usePathname: vi.fn(() => '/yeu-thich'),
    permanentRedirect: vi.fn(),
}));

const reader = { id: 5, name: 'Toàn', role: 'USER' } as unknown as PublicUser;

const items: FavoriteItem[] = [
    { id: 1, slug: 'pho-thin-lo-duc', name: 'Phở Thìn Lò Đúc', address: '13 Lò Đúc', coverImage: null },
    { id: 2, slug: 'bun-cha-huong-lien', name: 'Bún chả Hương Liên', address: '24 Lê Văn Hưu', coverImage: null },
];

function favorites(overrides: Partial<Page<FavoriteItem>> = {}): Page<FavoriteItem> {
    return { items, total: 2, page: 1, limit: 12, ...overrides };
}

async function renderPage(searchParams: Record<string, string | string[]> = {}, locale: 'vi' | 'en' = 'vi') {
    renderWithIntl(
        await FavoritesPage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve(searchParams) }),
        { locale },
    );
}

beforeEach(() => {
    vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
});

describe('FavoritesPage', () => {
    beforeEach(() => {
        vi.mocked(getCurrentUser).mockResolvedValue(reader);
        vi.mocked(apiGetAsUser).mockResolvedValue(favorites());
    });

    it('redirects signed-out readers to sign in and back', async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);

        await expect(renderPage()).rejects.toThrow('NEXT_REDIRECT /dang-nhap?next=%2Fyeu-thich');
        expect(apiGetAsUser).not.toHaveBeenCalled();
    });

    it('redirects when the session expires before the list loads', async () => {
        vi.mocked(apiGetAsUser).mockResolvedValue(null);

        await expect(renderPage()).rejects.toThrow('NEXT_REDIRECT /dang-nhap?next=%2Fyeu-thich');
    });

    it('lists the saved restaurants with links and remove buttons', async () => {
        await renderPage();

        expect(apiGetAsUser).toHaveBeenCalledWith('/favorites', { page: 1, limit: 12 });
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Quán yêu thích');
        expect(screen.getByText('2 quán đã lưu')).toBeInTheDocument();
        const cards = within(screen.getByRole('list', { name: 'Quán đã lưu' })).getAllByRole('listitem');
        expect(cards).toHaveLength(2);
        expect(within(cards[0]).getByRole('link', { name: 'Phở Thìn Lò Đúc' })).toHaveAttribute(
            'href',
            '/quan-an/pho-thin-lo-duc',
        );
        expect(within(cards[1]).getByRole('button', { name: 'Bỏ lưu Bún chả Hương Liên' })).toBeInTheDocument();
        expect(screen.queryByRole('navigation', { name: 'Phân trang' })).not.toBeInTheDocument();
    });

    it('passes a valid page to the API and paginates', async () => {
        vi.mocked(apiGetAsUser).mockResolvedValue(favorites({ page: 2, total: 26 }));

        await renderPage({ page: '2' });

        expect(apiGetAsUser).toHaveBeenCalledWith('/favorites', { page: 2, limit: 12 });
        const pagination = within(screen.getByRole('navigation', { name: 'Phân trang' }));
        expect(pagination.getByRole('link', { name: '3' })).toHaveAttribute('href', '/yeu-thich?page=3');
    });

    it('ignores invalid page values', async () => {
        await renderPage({ page: '-4' });
        await renderPage({ page: 'abc' });

        expect(apiGetAsUser).toHaveBeenNthCalledWith(1, '/favorites', { page: 1, limit: 12 });
        expect(apiGetAsUser).toHaveBeenNthCalledWith(2, '/favorites', { page: 1, limit: 12 });
    });

    it('shows the empty state with a link to the restaurant list', async () => {
        vi.mocked(apiGetAsUser).mockResolvedValue(favorites({ items: [], total: 0 }));

        await renderPage();

        expect(screen.getByText('Bạn chưa lưu quán nào')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Khám phá quán ăn' })).toHaveAttribute('href', '/quan-an');
        expect(screen.queryByText(/quán đã lưu/)).not.toBeInTheDocument();
    });

    it('offers the first page when the page is past the end', async () => {
        vi.mocked(apiGetAsUser).mockResolvedValue(favorites({ items: [], total: 3, page: 9 }));

        await renderPage({ page: '9' });

        expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute('href', '/yeu-thich');
    });

    it('shows the error state when the API fails', async () => {
        vi.mocked(apiGetAsUser).mockRejectedValue(new Error('down'));

        await renderPage();

        expect(screen.getByText('Không tải được dữ liệu')).toBeInTheDocument();
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });

    it('is never indexed', async () => {
        const metadata = await generateMetadata({ params: Promise.resolve({ locale: 'vi' }) });

        expect(metadata.robots).toEqual({ index: false, follow: false });
        expect(metadata.title).toBe('Quán yêu thích');
        expect(metadata.description).toBe('Những quán ăn bạn đã lưu trên HàNội Cuisine.');
        expect(metadata.alternates?.canonical).toBe('https://hanoicuisine.test/yeu-thich');
    });
});

describe('FavoritesPage in English', () => {
    beforeEach(() => {
        vi.mocked(getCurrentUser).mockResolvedValue(reader);
        vi.mocked(apiGetAsUser).mockResolvedValue(favorites());
    });

    it('redirects signed-out readers to the English sign-in page and back', async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);

        await expect(renderPage({}, 'en')).rejects.toThrow('NEXT_REDIRECT /en/dang-nhap?next=%2Fen%2Fyeu-thich');
    });

    it('lists the saved restaurants with English labels and /en links', async () => {
        vi.mocked(apiGetAsUser).mockResolvedValue(favorites({ page: 1, total: 26 }));

        await renderPage({}, 'en');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Favourite restaurants');
        expect(screen.getByText('26 saved restaurants')).toBeInTheDocument();
        const cards = within(screen.getByRole('list', { name: 'Saved restaurants' })).getAllByRole('listitem');
        expect(within(cards[0]).getByRole('link', { name: 'Phở Thìn Lò Đúc' })).toHaveAttribute(
            'href',
            '/en/quan-an/pho-thin-lo-duc',
        );
        expect(within(cards[0]).getByRole('img', { name: 'Photo of Phở Thìn Lò Đúc' })).toBeInTheDocument();
        expect(within(cards[1]).getByRole('button', { name: 'Remove Bún chả Hương Liên' })).toHaveTextContent('Remove');
        const pagination = within(screen.getByRole('navigation', { name: 'Pagination' }));
        expect(pagination.getByRole('link', { name: '2' })).toHaveAttribute('href', '/en/yeu-thich?page=2');
    });

    it('shows the English empty state with a link to the English restaurant list', async () => {
        vi.mocked(apiGetAsUser).mockResolvedValue(favorites({ items: [], total: 0 }));

        await renderPage({}, 'en');

        expect(screen.getByText("You haven't saved any restaurants yet")).toBeInTheDocument();
        expect(screen.getByText('Select “Save” on a restaurant page to add it here.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Explore restaurants' })).toHaveAttribute('href', '/en/quan-an');
    });

    it('offers the English first page when the page is past the end', async () => {
        vi.mocked(apiGetAsUser).mockResolvedValue(favorites({ items: [], total: 3, page: 9 }));

        await renderPage({ page: '9' }, 'en');

        expect(screen.getByText('No restaurants on this page')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to the first page' })).toHaveAttribute('href', '/en/yeu-thich');
    });

    it('builds English noindex metadata with the English canonical', async () => {
        const metadata = await generateMetadata({ params: Promise.resolve({ locale: 'en' }) });

        expect(metadata).toMatchObject({
            title: 'Favourite restaurants',
            description: "The restaurants you've saved on HàNội Cuisine.",
            robots: { index: false, follow: false },
            alternates: {
                canonical: 'https://hanoicuisine.test/en/yeu-thich',
                languages: { vi: 'https://hanoicuisine.test/yeu-thich', en: 'https://hanoicuisine.test/en/yeu-thich' },
            },
            openGraph: { locale: 'en_GB' },
        });
    });
});

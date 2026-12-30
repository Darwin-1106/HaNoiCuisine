// Search page tests: query parsing, grouped results, links, empty and error states, metadata and English UI
import { cleanup, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SearchResults } from '@/lib/api/types';
import { search } from '@/lib/api/public';
import { renderWithIntl } from '@/test/intl';
import SearchPage, { generateMetadata } from '../page';

vi.mock('@/lib/api/public', () => ({ search: vi.fn() }));

const searchMock = vi.mocked(search);

const results: SearchResults = {
    restaurants: [
        { name: 'Cà phê Giảng', slug: 'ca-phe-giang' },
        { name: 'Phở Thìn Lò Đúc', slug: 'pho-thin-lo-duc' },
    ],
    dishes: [{ name: 'Phở bò', slug: 'pho-bo' }],
    recipes: [{ title: 'Cách nấu phở bò Hà Nội', slug: 'cach-nau-pho-bo' }],
    articles: [],
};

const empty: SearchResults = { restaurants: [], dishes: [], recipes: [], articles: [] };

type Query = Record<string, string | string[] | undefined>;

function pageProps(searchParams: Query, locale: 'vi' | 'en' = 'vi') {
    return { params: Promise.resolve({ locale }), searchParams: Promise.resolve(searchParams) };
}

async function renderPage(searchParams: Query, locale: 'vi' | 'en' = 'vi') {
    return renderWithIntl(await SearchPage(pageProps(searchParams, locale)), { locale });
}

function group(name: string) {
    return screen.getByRole('region', { name });
}

beforeEach(() => {
    vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
});

describe('SearchPage', () => {
    beforeEach(() => {
        searchMock.mockReset();
    });

    it('shows the form and a prompt without calling the API when there is no query', async () => {
        await renderPage({});

        expect(screen.getByRole('heading', { level: 1, name: 'Tìm kiếm' })).toBeInTheDocument();
        const input = screen.getByRole('searchbox', { name: 'Từ khoá tìm kiếm' });
        expect(input).toHaveAttribute('name', 'q');
        expect(input).toHaveAttribute('maxLength', '100');
        expect(input).toBeRequired();
        expect(screen.getByRole('search')).toHaveAttribute('method', 'get');
        expect(screen.getByRole('search')).toHaveAttribute('action', '/tim-kiem');
        expect(screen.getByText('Bạn muốn ăn gì hôm nay?')).toBeInTheDocument();
        expect(searchMock).not.toHaveBeenCalled();
    });

    it('ignores a whitespace-only query', async () => {
        await renderPage({ q: '   ' });

        expect(searchMock).not.toHaveBeenCalled();
        expect(screen.getByText('Bạn muốn ăn gì hôm nay?')).toBeInTheDocument();
    });

    it('trims, takes the first value and caps the query at 100 characters', async () => {
        searchMock.mockResolvedValue(empty);
        await renderPage({ q: [`  ${'a'.repeat(120)} `, 'second'] });

        expect(searchMock).toHaveBeenCalledExactlyOnceWith('a'.repeat(100));
    });

    it('renders grouped results with counts and detail links', async () => {
        searchMock.mockResolvedValue(results);
        const { container } = await renderPage({ q: ' phở ' });

        expect(searchMock).toHaveBeenCalledExactlyOnceWith('phở');
        expect(screen.getByRole('searchbox')).toHaveValue('phở');
        expect(screen.getByText('4 kết quả')).toBeInTheDocument();
        expect(screen.getByText('4 kết quả').closest('p')).toHaveTextContent('4 kết quả cho “phở”');

        const restaurants = group('Quán ăn');
        expect(within(restaurants).getByText('2 kết quả')).toBeInTheDocument();
        expect(within(restaurants).getByRole('link', { name: 'Phở Thìn Lò Đúc' })).toHaveAttribute(
            'href',
            '/quan-an/pho-thin-lo-duc',
        );
        expect(within(group('Món ăn')).getByRole('link', { name: 'Phở bò' })).toHaveAttribute('href', '/mon-an/pho-bo');
        expect(within(group('Công thức')).getByRole('link', { name: 'Cách nấu phở bò Hà Nội' })).toHaveAttribute(
            'href',
            '/cong-thuc/cach-nau-pho-bo',
        );
        const articles = group('Cẩm nang');
        expect(within(articles).getByText('0 kết quả')).toBeInTheDocument();
        expect(within(articles).getByText('Không có kết quả.')).toBeInTheDocument();
        expect(container.querySelector('[lang]')).toBeNull();
    });

    it('links "Xem thêm" to list pages that support q, encoding the query', async () => {
        searchMock.mockResolvedValue({
            ...results,
            articles: [{ title: 'Mẹo đi ăn phố cổ', slug: 'meo-di-an-pho-co' }],
        });
        await renderPage({ q: 'phở & bún' });

        const expectedQuery = `q=${encodeURIComponent('phở').replace(/%20/g, '+')}+%26+b%C3%BAn`;
        expect(within(group('Quán ăn')).getByRole('link', { name: 'Xem thêm quán ăn' })).toHaveAttribute(
            'href',
            `/quan-an?${expectedQuery}`,
        );
        expect(within(group('Món ăn')).getByRole('link', { name: 'Xem thêm món ăn' })).toHaveAttribute(
            'href',
            `/mon-an?${expectedQuery}`,
        );
        expect(within(group('Cẩm nang')).getByRole('link', { name: 'Xem thêm cẩm nang' })).toHaveAttribute(
            'href',
            `/cam-nang?${expectedQuery}`,
        );
        expect(within(group('Công thức')).queryByRole('link', { name: /Xem thêm/ })).not.toBeInTheDocument();
    });

    it('encodes slugs in detail links', async () => {
        searchMock.mockResolvedValue({ ...empty, dishes: [{ name: 'Lạ', slug: 'a/b?c' }] });
        await renderPage({ q: 'la' });

        expect(screen.getByRole('link', { name: 'Lạ' })).toHaveAttribute('href', '/mon-an/a%2Fb%3Fc');
    });

    it('shows the no-results state and echoes the query as text', async () => {
        searchMock.mockResolvedValue(empty);
        const q = '<img src=x onerror=alert(1)>';
        const { container } = await renderPage({ q });

        expect(screen.getByText('Không tìm thấy kết quả')).toBeInTheDocument();
        expect(screen.getByText(new RegExp(`“${q.replace(/[()]/g, '\\$&')}”`))).toBeInTheDocument();
        expect(container.querySelector('img')).toBeNull();
        expect(screen.queryByRole('region')).not.toBeInTheDocument();
    });

    it('shows an error state when the API fails', async () => {
        searchMock.mockRejectedValue(new Error('down'));
        await renderPage({ q: 'phở' });

        expect(screen.getByRole('alert')).toHaveTextContent('Không tải được dữ liệu');
    });

    it('renders the English interface with /en links and form action while keeping API names', async () => {
        searchMock.mockResolvedValue({
            ...results,
            articles: [{ title: 'Mẹo đi ăn phố cổ', slug: 'meo-di-an-pho-co' }],
        });
        await renderPage({ q: 'phở' }, 'en');

        expect(screen.getByRole('heading', { level: 1, name: 'Search' })).toBeInTheDocument();
        expect(screen.getByRole('searchbox', { name: 'Search terms' })).toHaveAttribute(
            'placeholder',
            'Restaurants, dishes, recipes...',
        );
        expect(screen.getByRole('search')).toHaveAttribute('action', '/en/tim-kiem');
        expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
        expect(screen.getByText('5 results').closest('p')).toHaveTextContent('5 results for “phở”');

        const restaurants = group('Restaurants');
        expect(within(restaurants).getByText('2 results')).toBeInTheDocument();
        expect(within(restaurants).getByRole('link', { name: 'Phở Thìn Lò Đúc' })).toHaveAttribute(
            'href',
            '/en/quan-an/pho-thin-lo-duc',
        );
        expect(within(restaurants).getByRole('link', { name: 'More restaurants' })).toHaveAttribute(
            'href',
            `/en/quan-an?q=${encodeURIComponent('phở')}`,
        );
        expect(within(group('Dishes')).getByText('1 result')).toBeInTheDocument();
        expect(within(group('Recipes')).getByRole('link', { name: 'Cách nấu phở bò Hà Nội' })).toHaveAttribute(
            'href',
            '/en/cong-thuc/cach-nau-pho-bo',
        );
        expect(within(group('Guides')).getByRole('link', { name: 'More guides' })).toHaveAttribute(
            'href',
            `/en/cam-nang?q=${encodeURIComponent('phở')}`,
        );
    });

    it('marks Vietnamese result names with lang="vi" on English pages, but not the interface', async () => {
        searchMock.mockResolvedValue({
            ...results,
            articles: [{ title: 'Mẹo đi ăn phố cổ', slug: 'meo-di-an-pho-co' }],
        });
        await renderPage({ q: 'phở' }, 'en');

        for (const name of [
            'Cà phê Giảng',
            'Phở Thìn Lò Đúc',
            'Phở bò',
            'Cách nấu phở bò Hà Nội',
            'Mẹo đi ăn phố cổ',
        ]) {
            expect(screen.getByText(name)).toHaveAttribute('lang', 'vi');
        }
        expect(screen.getByRole('link', { name: 'Phở bò' })).not.toHaveAttribute('lang');
        expect(screen.getByRole('heading', { level: 2, name: 'Restaurants' }).closest('[lang]')).toBeNull();
        expect(screen.getByText('5 results').closest('[lang]')).toBeNull();
        expect(screen.getByRole('link', { name: 'More restaurants' }).querySelector('[lang]')).toBeNull();
    });

    it('shows the English prompt, empty and error states', async () => {
        await renderPage({}, 'en');
        expect(screen.getByText('What would you like to eat today?')).toBeInTheDocument();
        expect(screen.getByText('Enter a restaurant, dish, recipe or article.')).toBeInTheDocument();
        cleanup();

        searchMock.mockResolvedValue(empty);
        await renderPage({ q: 'xyz' }, 'en');
        expect(screen.getByText('No results found')).toBeInTheDocument();
        expect(
            screen.getByText('Nothing matches “xyz”. Try a shorter keyword or another dish name.'),
        ).toBeInTheDocument();
        cleanup();

        searchMock.mockRejectedValue(new Error('down'));
        await renderPage({ q: 'xyz' }, 'en');
        expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load the data");
    });

    it('shows "No results." in an empty English group', async () => {
        searchMock.mockResolvedValue({ ...empty, dishes: [{ name: 'Phở bò', slug: 'pho-bo' }] });
        await renderPage({ q: 'phở' }, 'en');

        expect(within(group('Restaurants')).getByText('0 results')).toBeInTheDocument();
        expect(within(group('Restaurants')).getByText('No results.')).toBeInTheDocument();
    });
});

describe('generateMetadata', () => {
    it('has a Vietnamese title and keeps result pages out of the index', async () => {
        const blank = await generateMetadata(pageProps({}));
        expect(blank.title).toBe('Tìm kiếm');
        expect(blank.description).toBeTruthy();
        expect(blank.robots).toBeUndefined();
        expect(blank.alternates?.canonical).toBe('https://hanoicuisine.test/tim-kiem');

        const withQuery = await generateMetadata(pageProps({ q: 'phở' }));
        expect(withQuery.title).toBe('Kết quả cho “phở”');
        expect(withQuery.robots).toEqual({ index: false, follow: true });
    });

    it('builds English titles with the /en canonical and hreflang alternates', async () => {
        const blank = await generateMetadata(pageProps({}, 'en'));
        expect(blank.title).toBe('Search');
        expect(blank.description).toBe('Search Hanoi restaurants, dishes, recipes and food guides.');
        expect(blank.alternates?.canonical).toBe('https://hanoicuisine.test/en/tim-kiem');
        expect(blank.alternates?.languages).toEqual({
            vi: 'https://hanoicuisine.test/tim-kiem',
            en: 'https://hanoicuisine.test/en/tim-kiem',
            'x-default': 'https://hanoicuisine.test/tim-kiem',
        });

        const withQuery = await generateMetadata(pageProps({ q: 'phở' }, 'en'));
        expect(withQuery.title).toBe('Results for “phở”');
        expect(withQuery.robots).toEqual({ index: false, follow: true });
    });
});

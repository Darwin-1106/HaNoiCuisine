// Search page tests: query parsing, grouped results, links, empty and error states
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SearchResults } from '@/lib/api/types';
import { search } from '@/lib/api/public';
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

async function renderPage(params: Record<string, string | string[] | undefined>) {
    render(await SearchPage({ searchParams: Promise.resolve(params) }));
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
        await renderPage({ q: ' phở ' });

        expect(searchMock).toHaveBeenCalledExactlyOnceWith('phở');
        expect(screen.getByRole('searchbox')).toHaveValue('phở');
        expect(screen.getByText('4 kết quả')).toBeInTheDocument();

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
    });

    it('links "Xem thêm" to list pages that support q, encoding the query', async () => {
        searchMock.mockResolvedValue({
            ...results,
            articles: [{ title: 'Mẹo đi ăn phố cổ', slug: 'meo-di-an-pho-co' }],
        });
        await renderPage({ q: 'phở & bún' });

        const expectedQuery = `q=${encodeURIComponent('phở').replace(/%20/g, '+')}+%26+b%C3%BAn`;
        expect(within(group('Quán ăn')).getByRole('link', { name: /Xem thêm/ })).toHaveAttribute(
            'href',
            `/quan-an?${expectedQuery}`,
        );
        expect(within(group('Món ăn')).getByRole('link', { name: /Xem thêm/ })).toHaveAttribute(
            'href',
            `/mon-an?${expectedQuery}`,
        );
        expect(within(group('Cẩm nang')).getByRole('link', { name: /Xem thêm/ })).toHaveAttribute(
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
        const { container } = render(await SearchPage({ searchParams: Promise.resolve({ q }) }));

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
});

describe('generateMetadata', () => {
    it('has a Vietnamese title and keeps result pages out of the index', async () => {
        const blank = await generateMetadata({ searchParams: Promise.resolve({}) });
        expect(blank.title).toBe('Tìm kiếm');
        expect(blank.description).toBeTruthy();
        expect(blank.robots).toBeUndefined();
        expect(blank.alternates?.canonical).toBe('https://hanoicuisine.test/tim-kiem');

        const withQuery = await generateMetadata({ searchParams: Promise.resolve({ q: 'phở' }) });
        expect(withQuery.title).toBe('Kết quả cho “phở”');
        expect(withQuery.robots).toEqual({ index: false, follow: true });
    });
});

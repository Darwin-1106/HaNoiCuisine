// Cẩm nang list page tests: featured article, search and paging params, empty states, links and English UI
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listArticles } from '@/lib/api/public';
import type { ArticleSummary } from '@/lib/api/types';
import { autumnArticle, page } from '@/test/fixtures';
import { renderWithIntl } from '@/test/intl';
import ArticlesPage, { generateMetadata } from '../page';

vi.mock('@/lib/api/public', () => ({ listArticles: vi.fn() }));

const autumn: ArticleSummary = {
    title: autumnArticle.title,
    slug: autumnArticle.slug,
    summary: autumnArticle.summary,
    coverImage: autumnArticle.coverImage,
    publishedAt: autumnArticle.publishedAt,
    author: autumnArticle.author,
};
const tips: ArticleSummary = {
    title: 'Mẹo đi ăn phố cổ',
    slug: 'meo-di-an-pho-co',
    summary: 'Hỏi giá trước và chọn quán đông người địa phương.',
    coverImage: null,
    publishedAt: '2026-10-10T00:00:00.000Z',
    author: null,
};
const breakfast: ArticleSummary = {
    ...tips,
    title: 'Ăn sáng ở Hà Nội: nên thử gì?',
    slug: 'an-sang-o-ha-noi',
    publishedAt: '2026-10-01T00:00:00.000Z',
    author: { name: 'Lan' },
};

async function renderPage(searchParams: Record<string, string | string[]> = {}, locale: 'vi' | 'en' = 'vi') {
    const page = await ArticlesPage({
        params: Promise.resolve({ locale }),
        searchParams: Promise.resolve(searchParams),
    });
    renderWithIntl(page, { locale });
}

function metadataFor(searchParams: Record<string, string> = {}, locale: 'vi' | 'en' = 'vi') {
    return generateMetadata({ params: Promise.resolve({ locale }), searchParams: Promise.resolve(searchParams) });
}

beforeEach(() => {
    vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
});

describe('ArticlesPage', () => {
    beforeEach(() => {
        vi.mocked(listArticles).mockResolvedValue(page([autumn, tips, breakfast]));
    });

    it('features the newest article and lists the others as links to their pages', async () => {
        await renderPage();

        expect(listArticles).toHaveBeenCalledWith({ page: 1, limit: 12 });
        expect(screen.getByRole('heading', { level: 1, name: 'Đọc trước khi đi ăn' })).toBeInTheDocument();

        const featured = screen.getByRole('article', { name: autumn.title });
        expect(within(featured).getByText(/Nổi bật/)).toHaveTextContent('Nổi bật · 20/10/2026 · Admin');
        expect(within(featured).getByText(autumn.summary as string)).toBeInTheDocument();
        expect(within(featured).getByRole('link', { name: `Đọc bài viết: ${autumn.title}` })).toHaveAttribute(
            'href',
            '/cam-nang/mua-thu-ha-noi-an-gi',
        );

        const list = screen.getByRole('list');
        const items = within(list).getAllByRole('listitem');
        expect(items).toHaveLength(2);
        expect(within(items[0]).getByRole('link', { name: tips.title })).toHaveAttribute(
            'href',
            '/cam-nang/meo-di-an-pho-co',
        );
        expect(within(items[0]).getByText('10/10/2026')).toHaveAttribute('datetime', tips.publishedAt);
        expect(within(items[1]).getByText(/Lan/)).toHaveTextContent('01/10/2026 · Lan');
        expect(within(list).queryByText(tips.summary as string)).not.toBeInTheDocument();
    });

    it('does not mark the featured article content with a lang attribute on Vietnamese pages', async () => {
        await renderPage();

        const featured = within(screen.getByRole('article', { name: autumn.title }));
        expect(featured.getByRole('heading', { level: 2, name: autumn.title })).not.toHaveAttribute('lang');
        expect(featured.getByText(autumn.summary as string)).not.toHaveAttribute('lang');
    });

    it('passes a trimmed search query and page to the API and shows results without a featured article', async () => {
        vi.mocked(listArticles).mockResolvedValue(page([tips], { total: 14, page: 2 }));

        await renderPage({ q: '  phố cổ  ', page: '2' });

        expect(listArticles).toHaveBeenCalledWith({ page: 2, limit: 12, q: 'phố cổ' });
        expect(screen.queryByRole('link', { name: /Đọc bài viết/ })).not.toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('14 bài viết cho “phố cổ”');
        expect(screen.getByRole('searchbox', { name: 'Tìm bài viết' })).toHaveValue('phố cổ');
        expect(screen.getByRole('search')).toHaveAttribute('action', '/cam-nang');
        expect(screen.getByRole('link', { name: 'Xoá tìm kiếm' })).toHaveAttribute('href', '/cam-nang');
        expect(screen.getByRole('link', { name: '1' })).toHaveAttribute('href', '/cam-nang?q=ph%E1%BB%91+c%E1%BB%95');
        expect(screen.getByRole('link', { name: '2' })).toHaveAttribute('aria-current', 'page');
    });

    it('lists every result as a card on the first page of a search, with no featured article', async () => {
        await renderPage({ q: 'thu' });

        expect(listArticles).toHaveBeenCalledWith({ page: 1, limit: 12, q: 'thu' });
        expect(screen.queryByText(/Nổi bật/)).not.toBeInTheDocument();
        expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(3);
        expect(screen.getByRole('link', { name: autumn.title })).toHaveAttribute(
            'href',
            '/cam-nang/mua-thu-ha-noi-an-gi',
        );
    });

    it('ignores invalid page values and caps the query at 100 characters', async () => {
        await renderPage({ page: '-3', q: 'a'.repeat(150) });

        expect(listArticles).toHaveBeenCalledWith({ page: 1, limit: 12, q: 'a'.repeat(100) });
    });

    it('ignores an empty query and repeated params beyond the first', async () => {
        await renderPage({ q: '   ', page: ['abc', '3'] });

        expect(listArticles).toHaveBeenCalledWith({ page: 1, limit: 12 });
    });

    it('shows an empty state when nothing matches the search', async () => {
        vi.mocked(listArticles).mockResolvedValue(page([]));

        await renderPage({ q: 'bún' });

        expect(screen.getByText('Không tìm thấy bài viết phù hợp')).toBeInTheDocument();
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });

    it('shows an empty state when there are no articles at all', async () => {
        vi.mocked(listArticles).mockResolvedValue(page([]));

        await renderPage();

        expect(screen.getByText('Chưa có bài viết nào')).toBeInTheDocument();
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('offers a way back when the page is past the end', async () => {
        vi.mocked(listArticles).mockResolvedValue(page([], { total: 3, page: 9 }));

        await renderPage({ page: '9' });

        expect(screen.getByText('Trang này không có bài viết')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Về trang đầu' })).toHaveAttribute('href', '/cam-nang');
    });

    it('encodes slugs in article links', async () => {
        vi.mocked(listArticles).mockResolvedValue(page([autumn, { ...tips, slug: 'a b/c' }]));

        await renderPage();

        expect(screen.getByRole('link', { name: tips.title })).toHaveAttribute('href', '/cam-nang/a%20b%2Fc');
    });

    it('describes the page and keeps filtered pages out of the index', async () => {
        const plain = await metadataFor();
        expect(plain.title).toBe('Cẩm nang');
        expect(plain.description).toBeTruthy();
        expect(plain.robots).toBeUndefined();
        expect(plain.alternates?.canonical).toBe('https://hanoicuisine.test/cam-nang');
        expect(plain.openGraph).toMatchObject({ title: 'Cẩm nang', locale: 'vi_VN', type: 'website' });

        const filtered = await metadataFor({ q: 'phở' });
        expect(filtered.robots).toEqual({ index: false, follow: true });
    });
});

describe('ArticlesPage in English', () => {
    beforeEach(() => {
        vi.mocked(listArticles).mockResolvedValue(page([autumn, tips, breakfast]));
    });

    it('renders the English interface and keeps /en on every internal link', async () => {
        await renderPage({}, 'en');

        expect(screen.getByRole('heading', { level: 1, name: 'Read before you eat' })).toBeInTheDocument();
        const featured = screen.getByRole('article', { name: autumn.title });
        expect(within(featured).getByText(/Featured/)).toHaveTextContent('Featured · 20/10/2026 · Admin');
        expect(within(featured).getByRole('link', { name: `Read article: ${autumn.title}` })).toHaveAttribute(
            'href',
            '/en/cam-nang/mua-thu-ha-noi-an-gi',
        );
        expect(screen.getByRole('link', { name: tips.title })).toHaveAttribute('href', '/en/cam-nang/meo-di-an-pho-co');
        expect(screen.getByRole('searchbox', { name: 'Search articles' })).toHaveAttribute(
            'placeholder',
            'Search articles...',
        );
        expect(screen.getByRole('search')).toHaveAttribute('action', '/en/cam-nang');
        expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
    });

    it('marks the Vietnamese featured article content with lang="vi" but not the English labels', async () => {
        await renderPage({}, 'en');

        const featured = within(screen.getByRole('article', { name: autumn.title }));
        expect(featured.getByRole('heading', { level: 2, name: autumn.title })).toHaveAttribute('lang', 'vi');
        expect(featured.getByText(autumn.summary as string)).toHaveAttribute('lang', 'vi');
        expect(featured.getByText(/Featured/)).not.toHaveAttribute('lang');
        expect(featured.getByRole('link', { name: `Read article: ${autumn.title}` })).not.toHaveAttribute('lang');
    });

    it('counts results with English plurals and links back to the English list', async () => {
        vi.mocked(listArticles).mockResolvedValue(page([tips], { total: 1 }));
        await renderPage({ q: 'phố cổ' }, 'en');

        expect(screen.getByRole('status')).toHaveTextContent('1 article for “phố cổ”');
        expect(screen.getByRole('link', { name: 'Clear search' })).toHaveAttribute('href', '/en/cam-nang');
        expect(screen.getByRole('heading', { level: 2, name: 'Search results' })).toBeInTheDocument();
    });

    it('shows English empty states', async () => {
        vi.mocked(listArticles).mockResolvedValue(page([]));
        await renderPage({ q: 'bún' }, 'en');
        expect(screen.getByText('No matching articles found')).toBeInTheDocument();

        vi.mocked(listArticles).mockResolvedValue(page([], { total: 3, page: 9 }));
        await renderPage({ page: '9' }, 'en');
        expect(screen.getByText('No articles on this page')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to the first page' })).toHaveAttribute('href', '/en/cam-nang');
    });

    it('builds English metadata with an /en canonical and hreflang alternates', async () => {
        const metadata = await metadataFor({}, 'en');

        expect(metadata.title).toBe('Guides');
        expect(metadata.alternates?.canonical).toBe('https://hanoicuisine.test/en/cam-nang');
        expect(metadata.alternates?.languages).toEqual({
            vi: 'https://hanoicuisine.test/cam-nang',
            en: 'https://hanoicuisine.test/en/cam-nang',
            'x-default': 'https://hanoicuisine.test/cam-nang',
        });
        expect(metadata.openGraph).toMatchObject({ locale: 'en_GB', alternateLocale: ['vi_VN'] });
    });
});

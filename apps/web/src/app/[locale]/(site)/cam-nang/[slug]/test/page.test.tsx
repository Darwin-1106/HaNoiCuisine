// Article detail page tests: header facts, lead, Markdown body, metadata, notFound for unknown slugs and English UI
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notFound } from 'next/navigation';
import { getArticle } from '@/lib/api/public';
import { autumnArticle } from '@/test/fixtures';
import { renderWithIntl } from '@/test/intl';
import ArticlePage, { generateMetadata } from '../page';

vi.mock('@/lib/api/public', () => ({ getArticle: vi.fn() }));
vi.mock('next/navigation', () => ({
    notFound: vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
    redirect: vi.fn(),
    permanentRedirect: vi.fn(),
}));

const props = (slug: string, locale: 'vi' | 'en' = 'vi') => ({ params: Promise.resolve({ locale, slug }) });

function readJsonLd(): Record<string, unknown> {
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);
    return JSON.parse(scripts[0].textContent ?? '');
}

beforeEach(() => {
    vi.stubEnv('SITE_URL', 'https://hanoicuisine.test');
});

describe('ArticlePage', () => {
    beforeEach(() => {
        vi.mocked(getArticle).mockResolvedValue(autumnArticle);
    });

    it('renders the title, date, author, reading time, lead and Markdown body', async () => {
        renderWithIntl(await ArticlePage(props('mua-thu-ha-noi-an-gi')));

        expect(getArticle).toHaveBeenCalledWith('mua-thu-ha-noi-an-gi');
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Mùa thu Hà Nội ăn gì?');
        expect(screen.getByText('20 tháng 10, 2026')).toHaveAttribute('datetime', autumnArticle.publishedAt);
        expect(screen.getByText('Bởi Admin')).toBeInTheDocument();
        expect(screen.getByText('1 phút đọc')).toBeInTheDocument();
        expect(screen.getByText(autumnArticle.summary as string)).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Cốm làng Vòng' })).toBeInTheDocument();
        expect(screen.getByText('Cốm non gói trong lá sen.')).toBeInTheDocument();
        expect(screen.getByRole('navigation', { name: 'Đường dẫn' })).toBeInTheDocument();
        expect(screen.getAllByRole('link', { name: /Cẩm nang|bài cẩm nang/ })[0]).toHaveAttribute('href', '/cam-nang');
        expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });

    it('leaves out the author and lead when the article has none and shows an https cover', async () => {
        vi.mocked(getArticle).mockResolvedValue({
            ...autumnArticle,
            author: null,
            summary: null,
            coverImage: 'https://images.example.com/thu.jpg',
        });

        renderWithIntl(await ArticlePage(props('mua-thu-ha-noi-an-gi')));

        expect(screen.queryByText(/Bởi/)).not.toBeInTheDocument();
        expect(screen.queryByText(autumnArticle.summary as string)).not.toBeInTheDocument();
        expect(screen.getByRole('img', { name: 'Ảnh bìa bài viết Mùa thu Hà Nội ăn gì?' })).toBeInTheDocument();
    });

    it('calls notFound when the API has no published article for the slug', async () => {
        vi.mocked(getArticle).mockResolvedValue(null);

        await expect(ArticlePage(props('ban-nhap'))).rejects.toThrow('NEXT_NOT_FOUND');
        expect(notFound).toHaveBeenCalled();
    });

    it('calls notFound without hitting the API for an invalid slug', async () => {
        await expect(ArticlePage(props('../admin'))).rejects.toThrow('NEXT_NOT_FOUND');
        await expect(ArticlePage(props('Mua_Thu'))).rejects.toThrow('NEXT_NOT_FOUND');
        expect(getArticle).not.toHaveBeenCalled();
    });

    it('uses the article title and summary for metadata', async () => {
        const metadata = await generateMetadata(props('mua-thu-ha-noi-an-gi'));

        expect(metadata.title).toBe('Mùa thu Hà Nội ăn gì?');
        expect(metadata.description).toBe(autumnArticle.summary);
        expect(metadata.alternates?.canonical).toBe('https://hanoicuisine.test/cam-nang/mua-thu-ha-noi-an-gi');
        expect(metadata.openGraph).toMatchObject({
            type: 'article',
            locale: 'vi_VN',
            url: 'https://hanoicuisine.test/cam-nang/mua-thu-ha-noi-an-gi',
            publishedTime: autumnArticle.publishedAt,
        });
    });

    it('embeds Article JSON-LD with headline, date, author and summary', async () => {
        renderWithIntl(await ArticlePage(props('mua-thu-ha-noi-an-gi')));

        expect(readJsonLd()).toMatchObject({
            '@type': 'Article',
            headline: 'Mùa thu Hà Nội ăn gì?',
            datePublished: autumnArticle.publishedAt,
            author: { '@type': 'Person', name: 'Admin' },
            description: autumnArticle.summary,
        });
    });

    it('falls back to a generated description and a not-found title', async () => {
        vi.mocked(getArticle)
            .mockResolvedValueOnce({ ...autumnArticle, summary: null })
            .mockResolvedValueOnce(null);

        expect((await generateMetadata(props('mua-thu-ha-noi-an-gi'))).description).toContain('Mùa thu Hà Nội ăn gì?');
        const missing = await generateMetadata(props('khong-co'));
        expect(missing.title).toBe('Không tìm thấy bài viết');
        expect(missing.robots).toEqual({ index: false, follow: true });
    });
});

describe('ArticlePage in English', () => {
    beforeEach(() => {
        vi.mocked(getArticle).mockResolvedValue({ ...autumnArticle, coverImage: 'https://images.example.com/thu.jpg' });
    });

    it('renders English labels around the Vietnamese content and links to the English list', async () => {
        renderWithIntl(await ArticlePage(props('mua-thu-ha-noi-an-gi', 'en')), { locale: 'en' });

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Mùa thu Hà Nội ăn gì?');
        expect(screen.getByText('20 October 2026')).toHaveAttribute('datetime', autumnArticle.publishedAt);
        expect(screen.getByText('By Admin')).toBeInTheDocument();
        expect(screen.getByText('1 min read')).toBeInTheDocument();
        expect(screen.getByRole('img', { name: 'Cover image for Mùa thu Hà Nội ăn gì?' })).toBeInTheDocument();
        expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Guides' })).toHaveAttribute('href', '/en/cam-nang');
        expect(screen.getByRole('link', { name: 'More guides' })).toHaveAttribute('href', '/en/cam-nang');
        expect(readJsonLd()).toMatchObject({
            url: 'https://hanoicuisine.test/en/cam-nang/mua-thu-ha-noi-an-gi',
            inLanguage: 'vi-VN',
        });
    });

    it('builds English metadata with an /en canonical and falls back to English texts', async () => {
        const metadata = await generateMetadata(props('mua-thu-ha-noi-an-gi', 'en'));
        expect(metadata.alternates?.canonical).toBe('https://hanoicuisine.test/en/cam-nang/mua-thu-ha-noi-an-gi');
        expect(metadata.alternates?.languages).toMatchObject({
            vi: 'https://hanoicuisine.test/cam-nang/mua-thu-ha-noi-an-gi',
            en: 'https://hanoicuisine.test/en/cam-nang/mua-thu-ha-noi-an-gi',
        });
        expect(metadata.openGraph).toMatchObject({ type: 'article', locale: 'en_GB' });

        vi.mocked(getArticle)
            .mockResolvedValueOnce({ ...autumnArticle, summary: null })
            .mockResolvedValueOnce(null);
        expect((await generateMetadata(props('mua-thu-ha-noi-an-gi', 'en'))).description).toBe(
            '“Mùa thu Hà Nội ăn gì?”, a guide to eating in Hanoi.',
        );
        expect((await generateMetadata(props('khong-co', 'en'))).title).toBe('Article not found');
    });
});

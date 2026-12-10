// Article detail page tests: header facts, lead, Markdown body, metadata and notFound for unknown slugs
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notFound } from 'next/navigation';
import { getArticle } from '@/lib/api/public';
import { autumnArticle } from '@/test/fixtures';
import ArticlePage, { generateMetadata } from '../page';

vi.mock('@/lib/api/public', () => ({ getArticle: vi.fn() }));
vi.mock('next/navigation', () => ({
    notFound: vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
}));

const props = (slug: string) => ({ params: Promise.resolve({ slug }) });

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
        render(await ArticlePage(props('mua-thu-ha-noi-an-gi')));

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

        render(await ArticlePage(props('mua-thu-ha-noi-an-gi')));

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
        render(await ArticlePage(props('mua-thu-ha-noi-an-gi')));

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

// Article helper tests: status from publishedAt, Hà Nội date-time, paths, validation limits and request bodies
import { describe, expect, it } from 'vitest';
import { articleStatus, editArticlePath, formatDateTime, publicArticlePath, withStatus } from '../article-status';
import {
    LIMITS,
    bodyBytes,
    emptyArticleValues,
    isHttpsUrl,
    toCreateBody,
    toUpdateBody,
    validateArticle,
    type ArticleFormValues,
} from '../article-validation';

const NOW = Date.parse('2026-12-07T05:00:00.000Z');

const valid: ArticleFormValues = {
    title: 'Phở bò',
    slug: 'pho-bo',
    summary: '',
    coverImage: '',
    contentMd: '## Nước dùng',
};

describe('articleStatus', () => {
    it('derives draft, published and scheduled from publishedAt', () => {
        expect(articleStatus(null, NOW)).toBe('draft');
        expect(articleStatus('not-a-date', NOW)).toBe('draft');
        expect(articleStatus('2026-12-07T05:00:00.000Z', NOW)).toBe('published');
        expect(articleStatus('2026-12-01T00:00:00.000Z', NOW)).toBe('published');
        expect(articleStatus('2026-12-07T05:00:01.000Z', NOW)).toBe('scheduled');
    });

    it('adds the status to every list item without dropping fields', () => {
        const items = [
            { id: 1, publishedAt: null },
            { id: 2, publishedAt: '2026-01-01T00:00:00.000Z' },
        ];
        expect(withStatus(items, NOW)).toEqual([
            { id: 1, publishedAt: null, status: 'draft' },
            { id: 2, publishedAt: '2026-01-01T00:00:00.000Z', status: 'published' },
        ]);
    });

    it('formats in Hà Nội time and builds encoded paths', () => {
        expect(formatDateTime('2026-11-20T17:30:00.000Z')).toBe('21/11/2026 lúc 00:30');
        expect(formatDateTime('bad')).toBe('—');
        expect(publicArticlePath('an-sang')).toBe('/cam-nang/an-sang');
        expect(publicArticlePath('a/b?c')).toBe('/cam-nang/a%2Fb%3Fc');
        expect(editArticlePath(5)).toBe('/admin/bai-viet/5');
    });
});

describe('validateArticle', () => {
    it('accepts a valid article and requires title, slug and content', () => {
        expect(validateArticle(valid)).toEqual({});
        expect(Object.keys(validateArticle(emptyArticleValues)).sort()).toEqual(['contentMd', 'slug', 'title']);
        expect(validateArticle({ ...valid, contentMd: '  \n ' }).contentMd).toBe('Nhập nội dung bài viết.');
    });

    it('mirrors the API length limits', () => {
        expect(validateArticle({ ...valid, title: 'a'.repeat(LIMITS.title) }).title).toBeUndefined();
        expect(validateArticle({ ...valid, title: 'a'.repeat(LIMITS.title + 1) }).title).toBeDefined();
        expect(validateArticle({ ...valid, slug: 'a'.repeat(LIMITS.slug) }).slug).toBeUndefined();
        expect(validateArticle({ ...valid, slug: 'a'.repeat(LIMITS.slug + 1) }).slug).toBeDefined();
        expect(validateArticle({ ...valid, summary: 'a'.repeat(LIMITS.summary) }).summary).toBeUndefined();
        expect(validateArticle({ ...valid, summary: 'a'.repeat(LIMITS.summary + 1) }).summary).toBeDefined();
        expect(validateArticle({ ...valid, contentMd: 'a'.repeat(LIMITS.contentMd) }).contentMd).toBeUndefined();
        expect(validateArticle({ ...valid, contentMd: 'a'.repeat(LIMITS.contentMd + 1) }).contentMd).toBeDefined();
    });

    it('rejects bad slugs and non-https cover images', () => {
        for (const slug of ['Pho-bo', 'pho bo', 'phở', '-pho', 'pho-', 'pho--bo']) {
            expect(validateArticle({ ...valid, slug }).slug).toBeDefined();
        }
        for (const coverImage of ['http://a.vn/x.jpg', 'javascript:alert(1)', 'a.vn/x.jpg', 'ftp://a.vn/x']) {
            expect(validateArticle({ ...valid, coverImage }).coverImage).toBeDefined();
        }
        expect(validateArticle({ ...valid, coverImage: 'https://a.vn/x.jpg' }).coverImage).toBeUndefined();
        expect(isHttpsUrl('https://a.vn')).toBe(true);
        expect(isHttpsUrl('HTTPS://a.vn')).toBe(true);
        expect(isHttpsUrl('https:/')).toBe(false);
    });
});

describe('request bodies', () => {
    it('builds a create body with trimmed text, untouched Markdown and null optionals', () => {
        expect(toCreateBody({ ...valid, title: '  Phở  ', summary: '  ', contentMd: '  x  ' })).toEqual({
            title: 'Phở',
            slug: 'pho-bo',
            summary: null,
            coverImage: null,
            contentMd: '  x  ',
        });
    });

    it('sends only changed fields on update', () => {
        expect(toUpdateBody(valid, valid)).toEqual({});
        expect(toUpdateBody(valid, { ...valid, title: ' Phở bò ' })).toEqual({});
        expect(toUpdateBody({ ...valid, summary: 'Cũ' }, { ...valid, summary: '' })).toEqual({ summary: null });
        expect(toUpdateBody(valid, { ...valid, contentMd: 'Mới' })).toEqual({ contentMd: 'Mới' });
    });

    it('measures the UTF-8 size of the JSON body', () => {
        expect(bodyBytes({ a: 'ệ' })).toBe(JSON.stringify({ a: 'ệ' }).length + 2);
    });
});

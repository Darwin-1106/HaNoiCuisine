// Article form values: client checks mirroring the API limits, request bodies, changed fields and Vietnamese field messages
import { changedFields, isSlug, toNullable } from '@/components/admin/form-utils';
import type { AdminArticleCreateBody, AdminArticleDetail, AdminArticleUpdateBody } from '@/lib/api/admin-types';

export const LIMITS = { title: 250, slug: 270, summary: 500, coverImage: 500, contentMd: 50_000 } as const;

export const MAX_BODY_BYTES = 100 * 1024;

export type ArticleFormValues = {
    title: string;
    slug: string;
    summary: string;
    coverImage: string;
    contentMd: string;
};

export type ArticleField = keyof ArticleFormValues;

export type ArticleFieldErrors = Partial<Record<ArticleField, string>>;

export const emptyArticleValues: ArticleFormValues = {
    title: '',
    slug: '',
    summary: '',
    coverImage: '',
    contentMd: '',
};

export const articleFieldMessages: Record<ArticleField, string> = {
    title: 'Tiêu đề cần từ 1 đến 250 ký tự.',
    slug: 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang, tối đa 270 ký tự.',
    summary: 'Tóm tắt tối đa 500 ký tự.',
    coverImage: 'Ảnh bìa phải là đường dẫn https:// hợp lệ, tối đa 500 ký tự.',
    contentMd: 'Nội dung không được để trống và tối đa 50.000 ký tự.',
};

export function valuesFromArticle(article: AdminArticleDetail): ArticleFormValues {
    return {
        title: article.title,
        slug: article.slug,
        summary: article.summary ?? '',
        coverImage: article.coverImage ?? '',
        contentMd: article.contentMd,
    };
}

export function isHttpsUrl(value: string): boolean {
    try {
        return new URL(value).protocol === 'https:';
    } catch {
        return false;
    }
}

export function validateArticle(values: ArticleFormValues): ArticleFieldErrors {
    const errors: ArticleFieldErrors = {};
    const title = values.title.trim();
    if (!title) {
        errors.title = 'Nhập tiêu đề bài viết.';
    } else if (title.length > LIMITS.title) {
        errors.title = articleFieldMessages.title;
    }
    const slug = values.slug.trim();
    if (!slug) {
        errors.slug = 'Nhập slug cho đường dẫn.';
    } else if (!isSlug(slug, LIMITS.slug)) {
        errors.slug = articleFieldMessages.slug;
    }
    if (values.summary.trim().length > LIMITS.summary) {
        errors.summary = articleFieldMessages.summary;
    }
    const cover = values.coverImage.trim();
    if (cover && (cover.length > LIMITS.coverImage || !isHttpsUrl(cover))) {
        errors.coverImage = articleFieldMessages.coverImage;
    }
    if (!values.contentMd.trim()) {
        errors.contentMd = 'Nhập nội dung bài viết.';
    } else if (values.contentMd.length > LIMITS.contentMd) {
        errors.contentMd = articleFieldMessages.contentMd;
    }
    return errors;
}

export function toCreateBody(values: ArticleFormValues): AdminArticleCreateBody {
    return {
        title: values.title.trim(),
        slug: values.slug.trim(),
        summary: toNullable(values.summary),
        coverImage: toNullable(values.coverImage),
        contentMd: values.contentMd,
    };
}

export function toUpdateBody(initial: ArticleFormValues, current: ArticleFormValues): AdminArticleUpdateBody {
    return changedFields<AdminArticleCreateBody>(toCreateBody(initial), toCreateBody(current));
}

export function bodyBytes(body: unknown): number {
    return new TextEncoder().encode(JSON.stringify(body)).length;
}

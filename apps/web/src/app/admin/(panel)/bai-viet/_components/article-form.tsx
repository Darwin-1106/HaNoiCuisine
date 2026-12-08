// Create or edit an article: validated fields, Markdown body with live preview, POST on create and changed-field PATCH on edit
'use client';

import { useRouter } from 'next/navigation';
import { useDeferredValue, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { TextArea, TextField } from '@/components/admin/fields';
import { FormActions } from '@/components/admin/form-actions';
import { slugify } from '@/components/admin/form-utils';
import { EditLayout, FormCard } from '@/components/admin/layout-blocks';
import { Notice } from '@/components/admin/notice';
import { useAdminMutation } from '@/components/admin/use-admin-mutation';
import type { AdminArticleDetail, AdminArticleResponse } from '@/lib/api/admin-types';
import { ARTICLES_PATH, editArticlePath } from '../_lib/article-status';
import {
    LIMITS,
    MAX_BODY_BYTES,
    articleFieldMessages,
    bodyBytes,
    emptyArticleValues,
    toCreateBody,
    toUpdateBody,
    validateArticle,
    valuesFromArticle,
    type ArticleField,
    type ArticleFieldErrors,
    type ArticleFormValues,
} from '../_lib/article-validation';
import { ArticlePreview } from './article-preview';

export type ArticleFormProps = { article?: AdminArticleDetail; side?: ReactNode };

const FIELD_ORDER: ArticleField[] = ['title', 'slug', 'summary', 'coverImage', 'contentMd'];

export const TOO_LARGE = 'Bài viết quá dài để gửi một lần (giới hạn khoảng 100 kB). Hãy rút gọn nội dung.';

export function ArticleForm({ article, side }: ArticleFormProps) {
    const editing = article !== undefined;
    const router = useRouter();
    const formRef = useRef<HTMLFormElement>(null);
    const [baseline, setBaseline] = useState<ArticleFormValues>(() =>
        article ? valuesFromArticle(article) : emptyArticleValues,
    );
    const [values, setValues] = useState<ArticleFormValues>(baseline);
    const [slugTouched, setSlugTouched] = useState(editing);
    const [clientErrors, setClientErrors] = useState<ArticleFieldErrors>({});
    const [notice, setNotice] = useState<{ tone: 'success' | 'info' | 'error'; text: string } | null>(null);
    const mutation = useAdminMutation({ fieldMessages: articleFieldMessages, refresh: editing });
    const previewContent = useDeferredValue(values.contentMd);

    const errorFor = (field: ArticleField): string | undefined => {
        if (clientErrors[field]) {
            return clientErrors[field];
        }
        if (field === 'slug' && mutation.status === 409 && mutation.error) {
            return mutation.error;
        }
        return mutation.fieldErrors[field];
    };

    const update = (field: ArticleField, value: string) => {
        setNotice(null);
        setClientErrors((current) => ({ ...current, [field]: undefined }));
        setValues((current) => {
            const next = { ...current, [field]: value };
            if (field === 'title' && !slugTouched) {
                next.slug = slugify(value, LIMITS.slug);
            }
            return next;
        });
    };

    const focusField = (field: ArticleField) => {
        formRef.current?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
    };

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setNotice(null);
        mutation.reset();
        const errors = validateArticle(values);
        setClientErrors(errors);
        const firstInvalid = FIELD_ORDER.find((field) => errors[field]);
        if (firstInvalid) {
            focusField(firstInvalid);
            return;
        }
        const body = editing ? toUpdateBody(baseline, values) : toCreateBody(values);
        if (Object.keys(body).length === 0) {
            setNotice({ tone: 'info', text: 'Chưa có thay đổi nào để lưu.' });
            return;
        }
        if (bodyBytes(body) > MAX_BODY_BYTES) {
            setNotice({ tone: 'error', text: TOO_LARGE });
            return;
        }
        if (editing) {
            const result = await mutation.run<AdminArticleResponse>(`/admin/articles/${article.id}`, 'PATCH', body);
            if (result.ok) {
                const saved = valuesFromArticle(result.data.article);
                setBaseline(saved);
                setValues(saved);
                setNotice({ tone: 'success', text: 'Đã lưu thay đổi.' });
            }
            return;
        }
        const result = await mutation.run<AdminArticleResponse>('/admin/articles', 'POST', body);
        if (result.ok) {
            router.push(`${editArticlePath(result.data.article.id)}?da-tao=1`);
        }
    };

    return (
        <form ref={formRef} noValidate onSubmit={onSubmit} aria-label={editing ? 'Sửa bài viết' : 'Viết bài mới'}>
            <EditLayout
                main={
                    <>
                        {mutation.error && mutation.status !== 409 ? (
                            <Notice tone="error">{mutation.error}</Notice>
                        ) : null}
                        {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
                        <FormCard title="Thông tin bài viết">
                            <TextField
                                label="Tiêu đề"
                                name="title"
                                required
                                maxLength={LIMITS.title}
                                value={values.title}
                                onChange={(event) => update('title', event.target.value)}
                                error={errorFor('title')}
                            />
                            <TextField
                                label="Slug"
                                name="slug"
                                required
                                maxLength={LIMITS.slug}
                                autoComplete="off"
                                spellCheck={false}
                                value={values.slug}
                                onChange={(event) => {
                                    setSlugTouched(true);
                                    update('slug', event.target.value);
                                }}
                                error={errorFor('slug')}
                                hint={`Chữ thường không dấu, số và dấu gạch ngang. Đường dẫn: /cam-nang/${values.slug.trim() || '...'}`}
                            />
                            <TextArea
                                label="Tóm tắt"
                                name="summary"
                                rows={3}
                                maxLength={LIMITS.summary}
                                showCount
                                value={values.summary}
                                onChange={(event) => update('summary', event.target.value)}
                                error={errorFor('summary')}
                                hint="Tuỳ chọn. Hiện trên thẻ bài viết."
                            />
                            <TextField
                                label="Ảnh bìa (URL)"
                                name="coverImage"
                                type="url"
                                inputMode="url"
                                maxLength={LIMITS.coverImage}
                                placeholder="https://..."
                                value={values.coverImage}
                                onChange={(event) => update('coverImage', event.target.value)}
                                error={errorFor('coverImage')}
                                hint="Tuỳ chọn. Chỉ nhận đường dẫn https://; để trống nếu không có."
                            />
                        </FormCard>
                        <FormCard
                            title="Nội dung"
                            description="Viết bằng Markdown. Không nhận HTML và ảnh chèn trong bài."
                        >
                            <div className="grid gap-5 xl:grid-cols-2">
                                <TextArea
                                    label="Nội dung Markdown"
                                    name="contentMd"
                                    required
                                    rows={20}
                                    maxLength={LIMITS.contentMd}
                                    showCount
                                    spellCheck
                                    value={values.contentMd}
                                    onChange={(event) => update('contentMd', event.target.value)}
                                    error={errorFor('contentMd')}
                                    hint="## Tiêu đề mục, **đậm**, *nghiêng*, - danh sách, [liên kết](https://...)"
                                />
                                <section aria-labelledby="xem-truoc-bai-viet" className="flex min-w-0 flex-col gap-2">
                                    <h3 id="xem-truoc-bai-viet" className="text-sm/5 font-semibold text-ink">
                                        Xem trước
                                    </h3>
                                    <div className="max-h-[640px] min-h-40 overflow-y-auto rounded-[10px] border border-line bg-page px-4 py-3">
                                        <ArticlePreview content={previewContent} />
                                    </div>
                                </section>
                            </div>
                        </FormCard>
                    </>
                }
                side={
                    <>
                        {side}
                        <div className="rounded-2xl border border-line bg-surface p-5">
                            <FormActions
                                pending={mutation.pending}
                                layout="stack"
                                submitLabel={editing ? 'Lưu thay đổi' : 'Tạo bản nháp'}
                                pendingLabel={editing ? 'Đang lưu...' : 'Đang tạo...'}
                                cancelHref={ARTICLES_PATH}
                            />
                            {editing ? null : (
                                <p className="mt-3 text-xs/4 font-medium text-ink-muted">
                                    Bài mới được lưu dạng bản nháp. Bạn xuất bản sau khi tạo.
                                </p>
                            )}
                        </div>
                    </>
                }
            />
        </form>
    );
}

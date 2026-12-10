// Admin edit-article page: loads the article, shows the editor, publication controls and article facts
import { DeleteEntityButton } from '@/components/admin/delete-entity-button';
import { notFound } from 'next/navigation';
import { formatShortDate } from '@/components/admin/format';
import { AdminPageHeader, MetaRow } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { Notice } from '@/components/admin/notice';
import { getAdminArticle, orSignIn, parseAdminId } from '@/lib/api/admin';
import { getParam, type SearchParams } from '@/lib/search-params';
import { ArticleForm } from '../_components/article-form';
import { PublicationPanel } from '../_components/publication-panel';
import { articleStatus, editArticlePath } from '../_lib/article-status';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Sửa bài viết', 'Chỉnh sửa và xuất bản bài viết cẩm nang.');

type Props = { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> };

export default async function AdminEditArticlePage({ params, searchParams }: Props) {
    const id = parseAdminId((await params).id);
    if (id === null) {
        notFound();
    }
    const created = getParam(await searchParams, 'da-tao') === '1';
    const article = orSignIn(await getAdminArticle(id), editArticlePath(id));
    const status = articleStatus(article.publishedAt);

    return (
        <>
            <AdminPageHeader title={`Sửa bài: ${article.title}`}>
                <DeleteEntityButton
                    apiPath={`/admin/articles/${article.id}`}
                    listHref="/admin/bai-viet"
                    label="Xoá bài viết"
                    title="Xoá bài viết này?"
                >
                    <strong className="font-semibold text-ink">{article.title}</strong> sẽ bị xoá vĩnh viễn. Không thể
                    hoàn tác.
                </DeleteEntityButton>
            </AdminPageHeader>
            {created ? (
                <Notice tone="success">Đã tạo bản nháp. Bài chỉ hiện trên trang sau khi bạn xuất bản.</Notice>
            ) : null}
            <ArticleForm
                article={article}
                side={
                    <>
                        <PublicationPanel
                            articleId={article.id}
                            title={article.title}
                            slug={article.slug}
                            status={status}
                            publishedAt={article.publishedAt}
                        />
                        <section
                            aria-labelledby="thong-tin-bai-viet"
                            className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5"
                        >
                            <h2 id="thong-tin-bai-viet" className="text-lg/[26px] font-semibold text-ink">
                                Thông tin
                            </h2>
                            <dl className="flex flex-col gap-2">
                                <MetaRow label="Mã bài" value={`#${article.id}`} />
                                <MetaRow
                                    label="Tạo lúc"
                                    value={
                                        <time dateTime={article.createdAt}>{formatShortDate(article.createdAt)}</time>
                                    }
                                />
                            </dl>
                        </section>
                    </>
                }
            />
        </>
    );
}

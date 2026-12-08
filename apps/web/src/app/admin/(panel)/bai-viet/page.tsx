// Admin articles list: newest first with status from publishedAt, inline publish switch and edit links
import Link from 'next/link';
import { iconButtonClass } from '@/components/admin/button';
import { DataCell, DataRow, DataTable, PrimaryCell, TableFooter } from '@/components/admin/data-table';
import { formatShortDate, rangeSummary } from '@/components/admin/format';
import { AdminIcon } from '@/components/admin/icons';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { Tag } from '@/components/ui/tag';
import { getAdminArticles, orSignIn } from '@/lib/api/admin';
import { getPage, type SearchParams } from '@/lib/search-params';
import { PublishToggle } from './_components/publish-toggle';
import { ARTICLES_PATH, editArticlePath, statusLabels, withStatus, type ArticleStatus } from './_lib/article-status';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Bài viết', 'Quản lý bài viết cẩm nang.');

const PAGE_SIZE = 20;

const statusTones: Record<ArticleStatus, 'neutral' | 'brand' | 'success'> = {
    draft: 'neutral',
    scheduled: 'brand',
    published: 'success',
};

export default async function AdminArticlesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const page = getPage(await searchParams);
    const path = page > 1 ? `${ARTICLES_PATH}?page=${page}` : ARTICLES_PATH;
    const articles = orSignIn(await getAdminArticles({ page, limit: PAGE_SIZE }), path);
    const pastEnd = articles.items.length === 0 && articles.total > 0;

    return (
        <>
            <AdminPageHeader
                title="Bài viết"
                description="Mới tạo trước. Bài mới là bản nháp cho đến khi xuất bản."
                action={{ href: `${ARTICLES_PATH}/moi`, label: 'Viết bài mới' }}
            />
            <DataTable
                caption={`Danh sách bài viết, trang ${page}`}
                columns={[
                    { label: 'Bài viết' },
                    { label: 'Trạng thái' },
                    { label: 'Ngày đăng' },
                    { label: 'Tạo lúc' },
                    { label: 'Xuất bản' },
                    { label: 'Thao tác', srOnly: true },
                ]}
                isEmpty={articles.items.length === 0}
                emptyMessage={
                    pastEnd ? (
                        <>
                            Trang này không còn bài viết.{' '}
                            <Link href={ARTICLES_PATH} className="font-semibold text-ink-brand underline">
                                Về trang đầu
                            </Link>
                        </>
                    ) : (
                        'Chưa có bài viết nào.'
                    )
                }
                footer={
                    <TableFooter
                        summary={rangeSummary(
                            articles.page,
                            articles.limit,
                            articles.items.length,
                            articles.total,
                            'bài viết',
                        )}
                        page={articles.page}
                        total={articles.total}
                        limit={articles.limit}
                        basePath={ARTICLES_PATH}
                    />
                }
            >
                {withStatus(articles.items).map(({ status, ...article }) => {
                    return (
                        <DataRow key={article.id}>
                            <PrimaryCell
                                title={article.title}
                                subtitle={`/cam-nang/${article.slug}`}
                                href={editArticlePath(article.id)}
                            />
                            <DataCell className="whitespace-nowrap">
                                <Tag tone={statusTones[status]}>{statusLabels[status]}</Tag>
                            </DataCell>
                            <DataCell className="whitespace-nowrap">
                                {article.publishedAt ? (
                                    <time dateTime={article.publishedAt}>{formatShortDate(article.publishedAt)}</time>
                                ) : (
                                    <span aria-label="Chưa đăng">—</span>
                                )}
                            </DataCell>
                            <DataCell className="whitespace-nowrap text-ink-muted">
                                <time dateTime={article.createdAt}>{formatShortDate(article.createdAt)}</time>
                            </DataCell>
                            <DataCell>
                                <PublishToggle
                                    key={`${article.id}-${article.publishedAt ?? 'draft'}`}
                                    articleId={article.id}
                                    title={article.title}
                                    published={status === 'published'}
                                />
                            </DataCell>
                            <DataCell className="w-12">
                                <Link href={editArticlePath(article.id)} className={iconButtonClass}>
                                    <AdminIcon name="pencil" className="size-[18px]" />
                                    <span className="sr-only">Sửa bài viết {article.title}</span>
                                </Link>
                            </DataCell>
                        </DataRow>
                    );
                })}
            </DataTable>
        </>
    );
}

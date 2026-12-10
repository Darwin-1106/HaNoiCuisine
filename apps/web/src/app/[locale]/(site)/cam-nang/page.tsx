// Cẩm nang list: newest article featured, then the rest with title search and pagination
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { pageMetadata } from '@/components/seo/page-metadata';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/states';
import { resolveLocale, type LocaleParams } from '@/i18n/locale';
import { Link } from '@/i18n/navigation';
import { listArticles } from '@/lib/api/public';
import { getPage, getText, type SearchParams } from '@/lib/search-params';
import { ArticleCard } from './_components/article-card';
import { ARTICLE_QUERY_MAX, ArticleSearch } from './_components/article-search';
import { FeaturedArticle } from './_components/featured-article';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 12;

type PageProps = { params: LocaleParams; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
    const locale = await resolveLocale(params);
    const t = await getTranslations({ locale, namespace: 'articles.meta' });
    const query = await searchParams;
    const filtered = Boolean(getText(query, 'q', ARTICLE_QUERY_MAX)) || getPage(query) > 1;
    return pageMetadata({
        title: t('title'),
        description: t('description'),
        path: '/cam-nang',
        locale,
        noindex: filtered,
    });
}

export default async function ArticlesPage(props: PageProps) {
    await resolveLocale(props.params);
    const t = await getTranslations('articles.list');
    const params = await props.searchParams;
    const q = getText(params, 'q', ARTICLE_QUERY_MAX);
    const page = getPage(params);
    const data = await listArticles({ page, limit: PAGE_SIZE, ...(q ? { q } : {}) });

    const featured = !q && page === 1 ? data.items[0] : undefined;
    const rest = featured ? data.items.slice(1) : data.items;

    return (
        <Container className="pb-24">
            <PageHeader eyebrow={t('eyebrow')} title={t('title')}>
                <ArticleSearch q={q} />
            </PageHeader>

            {q ? (
                <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <p role="status" className="text-sm/[22px] text-ink-secondary">
                        {t('resultCount', { count: data.total, q })}
                    </p>
                    <Link href="/cam-nang" className={buttonClasses('ghost', 'sm', 'px-0')}>
                        {t('clearSearch')}
                    </Link>
                </div>
            ) : null}

            {data.total === 0 ? (
                <EmptyState title={q ? t('emptySearchTitle') : t('emptyTitle')}>
                    {q ? <p>{t('emptySearchHint')}</p> : null}
                </EmptyState>
            ) : data.items.length === 0 ? (
                <EmptyState title={t('pastEnd')}>
                    <Link href="/cam-nang" className={buttonClasses('ghost', 'sm')}>
                        {t('firstPage')}
                    </Link>
                </EmptyState>
            ) : (
                <div className="flex flex-col gap-6 md:gap-10">
                    {featured ? <FeaturedArticle article={featured} /> : null}
                    {rest.length > 0 ? (
                        <section aria-labelledby="danh-sach-bai-viet">
                            <h2 id="danh-sach-bai-viet" className="sr-only">
                                {q ? t('searchResults') : t('otherArticles')}
                            </h2>
                            <ul className="grid md:grid-cols-2 md:gap-6 lg:grid-cols-3">
                                {rest.map((article) => (
                                    <li key={article.slug}>
                                        <ArticleCard article={article} />
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ) : null}
                </div>
            )}

            <Pagination page={page} total={data.total} limit={PAGE_SIZE} basePath="/cam-nang" query={{ q }} />
        </Container>
    );
}

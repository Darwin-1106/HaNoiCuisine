// Article reading page: title, date, author and reading time, the summary as lead, then the Markdown body
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { Locale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { cache } from 'react';
import { ArrowLeft } from 'lucide-react';
import { JsonLd } from '@/components/seo/json-ld';
import { NOINDEX, pageMetadata } from '@/components/seo/page-metadata';
import { articleJsonLd } from '@/components/seo/structured-data';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { FoodImage } from '@/components/ui/food-image';
import { contentLang } from '@/i18n/content';
import { resolveLocale } from '@/i18n/locale';
import { Link } from '@/i18n/navigation';
import { localizedPath } from '@/i18n/paths';
import { getArticle } from '@/lib/api/public';
import { formatDate } from '@/lib/format';
import { getSlug } from '@/lib/search-params';
import { absoluteUrl } from '@/lib/site-url';
import { ArticleMarkdown } from '../_components/article-markdown';
import { readingMinutes } from '../_lib/article-format';
import '../cam-nang.css';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ locale: string; slug: string }> };

const loadArticle = cache(async (rawSlug: string) => {
    const slug = getSlug({ slug: rawSlug }, 'slug');
    return slug ? getArticle(slug) : null;
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const locale = await resolveLocale(params);
    const t = await getTranslations({ locale, namespace: 'articles.meta' });
    const article = await loadArticle((await params).slug);
    if (!article) {
        return { title: t('notFound'), robots: NOINDEX };
    }
    return pageMetadata({
        title: article.title,
        description: article.summary ?? t('fallbackDescription', { title: article.title }),
        path: articlePath(article.slug),
        locale,
        type: 'article',
        image: article.coverImage,
        publishedTime: article.publishedAt,
    });
}

function articlePath(slug: string): string {
    return `/cam-nang/${encodeURIComponent(slug)}`;
}

function articleUrl(slug: string, locale: Locale): string {
    return absoluteUrl(localizedPath(articlePath(slug), locale));
}

export default async function ArticlePage({ params }: PageProps) {
    const locale = await resolveLocale(params);
    const article = await loadArticle((await params).slug);
    if (!article) {
        notFound();
    }
    const [t, tCommon] = await Promise.all([getTranslations('articles.detail'), getTranslations('common')]);

    return (
        <Container className="pt-8 pb-24 md:pt-14">
            <article className="mx-auto max-w-3xl">
                <JsonLd data={articleJsonLd(article, articleUrl(article.slug, locale))} />
                <nav aria-label={tCommon('breadcrumb')}>
                    <Link href="/cam-nang" className={buttonClasses('ghost', 'sm', 'px-0')}>
                        <ArrowLeft aria-hidden="true" className="size-4" />
                        {t('back')}
                    </Link>
                </nav>

                <header className="mt-6 flex flex-col gap-4">
                    <h1 lang={contentLang(locale)} className="font-serif text-heading-s text-ink md:text-heading">
                        {article.title}
                    </h1>
                    <p className="flex flex-wrap gap-x-2 text-sm/[22px] text-ink-secondary">
                        <time dateTime={article.publishedAt}>{formatDate(article.publishedAt, locale)}</time>
                        {article.author ? (
                            <>
                                <span aria-hidden="true">·</span>
                                <span>{t('byAuthor', { name: article.author.name })}</span>
                            </>
                        ) : null}
                        <span aria-hidden="true">·</span>
                        <span>{t('readingTime', { minutes: readingMinutes(article.contentMd) })}</span>
                    </p>
                </header>

                {article.coverImage ? (
                    <FoodImage
                        src={article.coverImage}
                        alt={t('coverAlt', { title: article.title })}
                        className="mt-8 aspect-video rounded-3xl"
                        sizes="(min-width: 768px) 768px, 100vw"
                        priority
                    />
                ) : null}

                {article.summary ? (
                    <p
                        lang={contentLang(locale)}
                        className="mt-8 border-l-2 border-line-brand pl-5 font-serif text-title text-ink md:text-subheading"
                    >
                        {article.summary}
                    </p>
                ) : null}

                <ArticleMarkdown content={article.contentMd} />

                <footer className="mt-14 border-t border-line pt-8">
                    <Link href="/cam-nang" className={buttonClasses('secondary', 'md')}>
                        {t('more')}
                    </Link>
                </footer>
            </article>
        </Container>
    );
}

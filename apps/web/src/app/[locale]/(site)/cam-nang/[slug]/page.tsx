// Article reading page: title, date, author and reading time, the summary as lead, then the Markdown body
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ArrowLeft } from 'lucide-react';
import { JsonLd } from '@/components/seo/json-ld';
import { NOINDEX, pageMetadata } from '@/components/seo/page-metadata';
import { articleJsonLd } from '@/components/seo/structured-data';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { FoodImage } from '@/components/ui/food-image';
import { getArticle } from '@/lib/api/public';
import { formatDate } from '@/lib/format';
import { getSlug } from '@/lib/search-params';
import { absoluteUrl } from '@/lib/site-url';
import { ArticleMarkdown } from '../_components/article-markdown';
import { readingMinutes } from '../_lib/article-format';
import '../cam-nang.css';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ slug: string }> };

const loadArticle = cache(async (rawSlug: string) => {
    const slug = getSlug({ slug: rawSlug }, 'slug');
    return slug ? getArticle(slug) : null;
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const article = await loadArticle((await params).slug);
    if (!article) {
        return { title: 'Không tìm thấy bài viết', robots: NOINDEX };
    }
    return pageMetadata({
        title: article.title,
        description: article.summary ?? `Bài cẩm nang “${article.title}” về ẩm thực Hà Nội.`,
        path: articlePath(article.slug),
        type: 'article',
        image: article.coverImage,
        publishedTime: article.publishedAt,
    });
}

function articlePath(slug: string): string {
    return `/cam-nang/${encodeURIComponent(slug)}`;
}

export default async function ArticlePage({ params }: PageProps) {
    const article = await loadArticle((await params).slug);
    if (!article) {
        notFound();
    }

    return (
        <Container className="pt-8 pb-24 md:pt-14">
            <article className="mx-auto max-w-3xl">
                <JsonLd data={articleJsonLd(article, absoluteUrl(articlePath(article.slug)))} />
                <nav aria-label="Đường dẫn">
                    <Link href="/cam-nang" className={buttonClasses('ghost', 'sm', 'px-0')}>
                        <ArrowLeft aria-hidden="true" className="size-4" />
                        Cẩm nang
                    </Link>
                </nav>

                <header className="mt-6 flex flex-col gap-4">
                    <h1 className="font-serif text-heading-s text-ink md:text-heading">{article.title}</h1>
                    <p className="flex flex-wrap gap-x-2 text-sm/[22px] text-ink-secondary">
                        <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
                        {article.author ? (
                            <>
                                <span aria-hidden="true">·</span>
                                <span>Bởi {article.author.name}</span>
                            </>
                        ) : null}
                        <span aria-hidden="true">·</span>
                        <span>{readingMinutes(article.contentMd)} phút đọc</span>
                    </p>
                </header>

                {article.coverImage ? (
                    <FoodImage
                        src={article.coverImage}
                        alt={`Ảnh bìa bài viết ${article.title}`}
                        className="mt-8 aspect-video rounded-3xl"
                        sizes="(min-width: 768px) 768px, 100vw"
                        priority
                    />
                ) : null}

                {article.summary ? (
                    <p className="mt-8 border-l-2 border-line-brand pl-5 font-serif text-title text-ink md:text-subheading">
                        {article.summary}
                    </p>
                ) : null}

                <ArticleMarkdown content={article.contentMd} />

                <footer className="mt-14 border-t border-line pt-8">
                    <Link href="/cam-nang" className={buttonClasses('secondary', 'md')}>
                        Xem thêm bài cẩm nang
                    </Link>
                </footer>
            </article>
        </Container>
    );
}

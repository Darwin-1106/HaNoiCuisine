// Featured newest article: wide image beside the text on desktop, a stacked card on mobile
import { ArrowRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { buttonClasses } from '@/components/ui/button';
import { FoodImage } from '@/components/ui/food-image';
import { contentLang } from '@/i18n/content';
import { Link } from '@/i18n/navigation';
import type { ArticleSummary } from '@/lib/api/types';
import { articleHref } from '../_lib/article-format';
import { ArticleMeta } from './article-meta';

export function FeaturedArticle({ article }: { article: ArticleSummary }) {
    const t = useTranslations('articles.featured');
    const lang = contentLang(useLocale());

    return (
        <article
            aria-labelledby="bai-noi-bat"
            className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface md:rounded-3xl md:shadow-card lg:flex-row"
        >
            <div aria-hidden="true" className="lg:w-[56.7%] lg:shrink-0">
                <FoodImage
                    src={article.coverImage}
                    alt={article.title}
                    className="h-50 w-full md:h-80 lg:h-full lg:min-h-105"
                    sizes="(min-width: 1024px) 680px, 100vw"
                    priority
                />
            </div>
            <div className="flex flex-col gap-2 px-4 pt-3.5 pb-4 md:gap-4 md:p-8 lg:justify-center lg:px-12 lg:py-10">
                <ArticleMeta publishedAt={article.publishedAt} author={article.author} label={t('label')} />
                <h2
                    id="bai-noi-bat"
                    lang={lang}
                    className="font-serif text-[22px]/[29px] text-ink md:text-heading-s xl:text-heading"
                >
                    {article.title}
                </h2>
                {article.summary ? (
                    <p lang={lang} className="hidden text-base/[26px] text-ink-secondary md:block">
                        {article.summary}
                    </p>
                ) : null}
                <Link
                    href={articleHref(article.slug)}
                    className={buttonClasses(
                        'ghost',
                        'md',
                        'self-start px-0 md:bg-brand md:px-6 md:text-ink-inverse md:hover:bg-brand-hover md:hover:text-ink-inverse',
                    )}
                >
                    {t('read')}
                    <span className="sr-only">{t('readTitle', { title: article.title })}</span>
                    <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
            </div>
        </article>
    );
}

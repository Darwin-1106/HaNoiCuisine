// Article list item: a compact row with a square thumb on mobile, a cover card from tablet up
import { useLocale } from 'next-intl';
import { FoodImage } from '@/components/ui/food-image';
import { contentLang } from '@/i18n/content';
import { Link } from '@/i18n/navigation';
import type { ArticleSummary } from '@/lib/api/types';
import { articleHref } from '../_lib/article-format';
import { ArticleMeta } from './article-meta';

export function ArticleCard({ article }: { article: ArticleSummary }) {
    const locale = useLocale();
    return (
        <article className="group relative flex h-full gap-3.5 border-b border-line py-3.5 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand md:flex-col md:gap-0 md:overflow-hidden md:rounded-2xl md:border md:bg-surface md:py-0 md:shadow-card">
            <div aria-hidden="true" className="shrink-0 md:w-full">
                <FoodImage
                    src={article.coverImage}
                    alt={article.title}
                    className="size-21 rounded-xl md:h-50 md:w-full md:rounded-none"
                    sizes="(min-width: 1024px) 384px, (min-width: 768px) 50vw, 84px"
                />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5 md:gap-2 md:px-6 md:py-4">
                <ArticleMeta publishedAt={article.publishedAt} author={article.author} />
                <h3 lang={contentLang(locale)} className="font-serif text-[17px]/[22px] text-ink md:text-subheading">
                    <Link
                        href={articleHref(article.slug)}
                        className="after:absolute after:inset-0 group-hover:text-ink-brand focus-visible:outline-none"
                    >
                        {article.title}
                    </Link>
                </h3>
            </div>
        </article>
    );
}

// Uppercase eyebrow line with an optional label, the publish date and the author
import { useLocale } from 'next-intl';
import { formatShortDate } from '../_lib/article-format';

type ArticleMetaProps = {
    publishedAt: string;
    author: { name: string } | null;
    label?: string;
};

export function ArticleMeta({ publishedAt, author, label }: ArticleMetaProps) {
    const locale = useLocale();

    return (
        <p className="text-eyebrow font-medium text-ink-brand uppercase">
            {label ? `${label} · ` : null}
            <time dateTime={publishedAt}>{formatShortDate(publishedAt, locale)}</time>
            {author ? ` · ${author.name}` : null}
        </p>
    );
}

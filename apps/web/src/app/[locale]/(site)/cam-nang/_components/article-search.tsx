// GET search form for articles: keeps the query in the URL so results work without JavaScript
import { Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { buttonClasses } from '@/components/ui/button';
import { localizedPath } from '@/i18n/paths';

export const ARTICLE_QUERY_MAX = 100;

export function ArticleSearch({ q }: { q?: string }) {
    const t = useTranslations('articles.search');
    const locale = useLocale();

    return (
        <form action={localizedPath('/cam-nang', locale)} method="get" role="search" className="w-full max-w-[640px]">
            <label htmlFor="cam-nang-q" className="sr-only">
                {t('label')}
            </label>
            <div className="flex h-14 items-center gap-3 rounded-full border border-line bg-surface pr-1.5 pl-5 shadow-card focus-within:border-line-brand focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand">
                <Search aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
                <input
                    id="cam-nang-q"
                    name="q"
                    type="search"
                    required
                    maxLength={ARTICLE_QUERY_MAX}
                    defaultValue={q}
                    placeholder={t('placeholder')}
                    autoComplete="off"
                    enterKeyHint="search"
                    className="min-w-0 flex-1 bg-transparent text-base/[26px] text-ink placeholder:text-ink-muted focus:outline-none"
                />
                <button type="submit" className={buttonClasses('primary', 'md', 'shrink-0 px-4 sm:px-6')}>
                    {t('submit')}
                </button>
            </div>
        </form>
    );
}

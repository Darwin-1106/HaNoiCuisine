// Search page: query form, then results from GET /search grouped by restaurants, dishes, recipes and articles
import type { Metadata } from 'next';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight, BookOpen, ChefHat, Newspaper, Search, Store } from 'lucide-react';
import type { Locale } from 'next-intl';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { pageMetadata } from '@/components/seo/page-metadata';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { contentLang } from '@/i18n/content';
import { resolveLocale, type LocaleParams } from '@/i18n/locale';
import { Link } from '@/i18n/navigation';
import { localizedPath } from '@/i18n/paths';
import { search } from '@/lib/api/public';
import type { SearchResults } from '@/lib/api/types';
import { getText, type SearchParams } from '@/lib/search-params';

export const dynamic = 'force-dynamic';

const SEARCH_PATH = '/tim-kiem';
const MAX_QUERY_LENGTH = 100;

type Hit = { label: string; slug: string };

type Group = {
    key: keyof SearchResults;
    icon: LucideIcon;
    detailBase: string;
    listBase?: string;
    hits: Hit[];
};

type PageProps = { params: LocaleParams; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
    const locale = await resolveLocale(params);
    const t = await getTranslations({ locale, namespace: 'search.meta' });
    const q = getText(await searchParams, 'q', MAX_QUERY_LENGTH);
    return pageMetadata({
        title: q ? t('resultsTitle', { q }) : t('title'),
        description: t('description'),
        path: SEARCH_PATH,
        locale,
        noindex: Boolean(q),
    });
}

function toGroups(results: SearchResults): Group[] {
    return [
        {
            key: 'restaurants',
            icon: Store,
            detailBase: '/quan-an',
            listBase: '/quan-an',
            hits: results.restaurants.map((item) => ({ label: item.name, slug: item.slug })),
        },
        {
            key: 'dishes',
            icon: ChefHat,
            detailBase: '/mon-an',
            listBase: '/mon-an',
            hits: results.dishes.map((item) => ({ label: item.name, slug: item.slug })),
        },
        {
            key: 'recipes',
            icon: BookOpen,
            detailBase: '/cong-thuc',
            hits: results.recipes.map((item) => ({ label: item.title, slug: item.slug })),
        },
        {
            key: 'articles',
            icon: Newspaper,
            detailBase: '/cam-nang',
            listBase: '/cam-nang',
            hits: results.articles.map((item) => ({ label: item.title, slug: item.slug })),
        },
    ];
}

function SearchForm({ q, locale }: { q?: string; locale: Locale }) {
    const t = useTranslations('search.form');
    return (
        <form action={localizedPath(SEARCH_PATH, locale)} method="get" role="search" className="w-full max-w-[640px]">
            <label htmlFor="tim-kiem-q" className="sr-only">
                {t('label')}
            </label>
            <div className="flex h-14 items-center gap-3 rounded-full border border-line bg-surface pr-1.5 pl-5 shadow-card focus-within:border-line-brand focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand">
                <Search aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
                <input
                    id="tim-kiem-q"
                    name="q"
                    type="search"
                    required
                    minLength={1}
                    maxLength={MAX_QUERY_LENGTH}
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

function ResultGroup({ group, q, lang }: { group: Group; q: string; lang?: Locale }) {
    const t = useTranslations('search');
    const Icon = group.icon;
    const headingId = `nhom-${group.key}`;
    return (
        <section
            aria-labelledby={headingId}
            className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 shadow-card"
        >
            <div className="flex items-center justify-between gap-3">
                <h2 id={headingId} className="flex items-center gap-2 text-lg/[26px] font-semibold text-ink">
                    <Icon aria-hidden="true" className="size-5 text-ink-brand" />
                    {t(`groups.${group.key}`)}
                </h2>
                <span className="rounded-full bg-brand-subtle px-3 py-1 text-xs font-medium tracking-[0.2px] text-ink-brand">
                    {t('results.count', { count: group.hits.length })}
                </span>
            </div>
            {group.hits.length > 0 ? (
                <ul className="flex flex-col divide-y divide-line">
                    {group.hits.map((hit) => (
                        <li key={hit.slug}>
                            <Link
                                href={`${group.detailBase}/${encodeURIComponent(hit.slug)}`}
                                className="flex items-center justify-between gap-3 rounded-md py-3 text-base/[26px] text-ink hover:text-ink-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            >
                                <span lang={lang}>{hit.label}</span>
                                <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
                            </Link>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-sm/[22px] text-ink-muted">{t('results.none')}</p>
            )}
            {group.listBase && group.hits.length > 0 ? (
                <Link
                    href={`${group.listBase}?${new URLSearchParams({ q }).toString()}`}
                    className={buttonClasses('ghost', 'md', 'self-start px-0')}
                >
                    {t(`more.${group.key}`)}
                    <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
            ) : null}
        </section>
    );
}

function Results({ q, results, lang }: { q: string; results: SearchResults | null; lang?: Locale }) {
    const t = useTranslations('search.results');

    if (!results) {
        return <ErrorState />;
    }

    const groups = toGroups(results);
    const total = groups.reduce((sum, group) => sum + group.hits.length, 0);

    if (total === 0) {
        return <EmptyState title={t('emptyTitle')}>{t('emptyMessage', { q })}</EmptyState>;
    }

    return (
        <div className="flex flex-col gap-6">
            <p className="text-sm/[22px] text-ink-secondary">
                {t.rich('summary', {
                    count: total,
                    q,
                    strong: (chunks) => <span className="text-lg/[26px] font-semibold text-ink">{chunks}</span>,
                })}
            </p>
            <div className="grid gap-6 md:grid-cols-2">
                {groups.map((group) => (
                    <ResultGroup key={group.key} group={group} q={q} lang={lang} />
                ))}
            </div>
        </div>
    );
}

export default async function SearchPage({ params, searchParams }: PageProps) {
    const locale = await resolveLocale(params);
    const t = await getTranslations('search');
    const q = getText(await searchParams, 'q', MAX_QUERY_LENGTH);
    const results = q ? await search(q).catch(() => null) : null;

    return (
        <Container className="pb-16 md:pb-24">
            <PageHeader title={t('title')}>
                <SearchForm q={q} locale={locale} />
            </PageHeader>
            {q ? (
                <Results q={q} results={results} lang={contentLang(locale)} />
            ) : (
                <EmptyState title={t('prompt.title')}>{t('prompt.message')}</EmptyState>
            )}
        </Container>
    );
}

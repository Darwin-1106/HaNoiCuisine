// Dish list page: search by name, filter by season and page through the dishes of Hà Nội
import { Search } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { pageMetadata } from '@/components/seo/page-metadata';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/states';
import { resolveLocale, type LocaleParams } from '@/i18n/locale';
import { Link } from '@/i18n/navigation';
import { localizedPath } from '@/i18n/paths';
import { listDishes, listSeasons } from '@/lib/api/public';
import { getPage, getSlug, getText, type SearchParams } from '@/lib/search-params';
import { seasonLabel } from '../mon-theo-mua/season';
import { Breadcrumb } from './_components/breadcrumb';
import { DishCard } from './_components/dish-card';

export const dynamic = 'force-dynamic';

const LIST_PATH = '/mon-an';

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
    const locale = await resolveLocale(params);
    const t = await getTranslations({ locale, namespace: 'dishes.meta' });
    return pageMetadata({ title: t('title'), description: t('description'), path: LIST_PATH, locale });
}

const PAGE_SIZE = 12;

function filterHref(query: { q?: string; season?: string }): string {
    const params = new URLSearchParams();
    if (query.q) {
        params.set('q', query.q);
    }
    if (query.season) {
        params.set('season', query.season);
    }
    const search = params.toString();
    return search ? `${LIST_PATH}?${search}` : LIST_PATH;
}

const chipBase =
    'inline-flex items-center rounded-full border px-[18px] py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

export default async function DishesPage(props: { params: LocaleParams; searchParams: Promise<SearchParams> }) {
    const locale = await resolveLocale(props.params);
    const [t, tSeasons, tLayout] = await Promise.all([
        getTranslations('dishes'),
        getTranslations('seasons'),
        getTranslations('layout'),
    ]);
    const params = await props.searchParams;
    const q = getText(params, 'q');
    const season = getSlug(params, 'season');
    const page = getPage(params);

    const [result, seasons] = await Promise.all([
        listDishes({ q, season, page, limit: PAGE_SIZE }),
        listSeasons().catch(() => []),
    ]);
    const filtered = Boolean(q || season);

    return (
        <Container className="flex flex-col gap-6 pt-6 pb-10 md:gap-8 md:pt-14 md:pb-24">
            <header className="flex flex-col gap-3">
                <div className="hidden md:block">
                    <Breadcrumb items={[{ label: tLayout('nav.home'), href: '/' }, { label: t('meta.title') }]} />
                </div>
                <h1 className="font-serif text-heading-s text-ink md:text-heading">{t('list.title')}</h1>
                <form
                    action={localizedPath(LIST_PATH, locale)}
                    method="get"
                    role="search"
                    className="flex w-full max-w-[640px] items-center gap-3 rounded-full border border-line bg-surface py-1.5 pr-1.5 pl-5 shadow-card focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand"
                >
                    <Search aria-hidden="true" size={20} className="shrink-0 text-ink-muted" />
                    <label htmlFor="tim-mon" className="sr-only">
                        {t('list.search')}
                    </label>
                    <input
                        id="tim-mon"
                        name="q"
                        type="search"
                        defaultValue={q}
                        maxLength={100}
                        placeholder={t('list.placeholder')}
                        className="min-w-0 flex-1 bg-transparent text-base/[26px] text-ink placeholder:text-ink-muted focus:outline-none"
                    />
                    {season ? <input type="hidden" name="season" value={season} /> : null}
                    <button type="submit" className={buttonClasses('primary', 'md', 'shrink-0 max-md:px-4')}>
                        {t('list.submit')}
                    </button>
                </form>
            </header>

            <nav aria-label={t('list.seasonFilter')} className="-mx-6 overflow-x-auto px-6">
                <ul className="flex w-max gap-2">
                    <li>
                        <Link
                            href={filterHref({ q })}
                            aria-current={season ? undefined : 'page'}
                            className={`${chipBase} ${season ? 'border-line-strong bg-surface text-ink hover:bg-muted' : 'border-line-brand bg-brand-subtle text-ink'}`}
                        >
                            {t('list.allSeasons')}
                        </Link>
                    </li>
                    {seasons.map((item) => {
                        const active = item.slug === season;
                        return (
                            <li key={item.slug}>
                                <Link
                                    href={filterHref({ q, season: item.slug })}
                                    aria-current={active ? 'page' : undefined}
                                    className={`${chipBase} ${active ? 'border-line-brand bg-brand-subtle text-ink' : 'border-line-strong bg-surface text-ink hover:bg-muted'}`}
                                >
                                    {seasonLabel(item, tSeasons)}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            <section aria-label={t('list.results')} className="flex flex-col gap-6">
                <p className="flex items-baseline gap-2">
                    <span className="text-lg/[26px] font-semibold text-ink">
                        {t('list.count', { count: result.total })}
                    </span>
                    {filtered ? (
                        <span className="text-sm/[22px] text-ink-muted">
                            {t('list.matching', { count: result.total })}
                        </span>
                    ) : null}
                </p>
                {result.items.length > 0 ? (
                    <ul className="grid grid-cols-2 gap-3.5 md:grid-cols-3 md:gap-x-6 md:gap-y-8 lg:grid-cols-4">
                        {result.items.map((dish) => (
                            <li key={dish.slug}>
                                <DishCard
                                    name={dish.name}
                                    slug={dish.slug}
                                    image={dish.image}
                                    label={
                                        dish.seasons.map((item) => seasonLabel(item.season, tSeasons)).join(' · ') ||
                                        null
                                    }
                                />
                            </li>
                        ))}
                    </ul>
                ) : (
                    <EmptyState title={t('list.emptyTitle')}>
                        {filtered ? (
                            <Link href={LIST_PATH} className="font-semibold text-ink-brand underline">
                                {t('list.clearFilters')}
                            </Link>
                        ) : (
                            t('list.emptyAll')
                        )}
                    </EmptyState>
                )}
                <Pagination
                    page={page}
                    total={result.total}
                    limit={result.limit}
                    basePath={LIST_PATH}
                    query={{ q, season }}
                />
            </section>
        </Container>
    );
}

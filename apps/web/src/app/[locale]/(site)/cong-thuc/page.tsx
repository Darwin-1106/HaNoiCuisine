// Recipe list page: difficulty and dish filters, recipe cards and numbered pagination
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { pageMetadata } from '@/components/seo/page-metadata';
import { Container } from '@/components/ui/container';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/states';
import { resolveLocale, type LocaleParams } from '@/i18n/locale';
import { listDishes, listRecipes } from '@/lib/api/public';
import { getPage, getParam, getSlug, type SearchParams } from '@/lib/search-params';
import { Breadcrumb } from './breadcrumb';
import { RecipeCard } from './recipe-card';
import { DIFFICULTY_PARAMS, LIST_PATH, RecipeFilters, type DifficultyParam } from './recipe-filters';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
    const locale = await resolveLocale(params);
    const t = await getTranslations({ locale, namespace: 'recipes.meta' });
    return pageMetadata({ title: t('title'), description: t('description'), path: LIST_PATH, locale });
}

const PAGE_SIZE = 12;

function getDifficulty(params: SearchParams): DifficultyParam | undefined {
    const value = getParam(params, 'difficulty')?.toLowerCase();
    return DIFFICULTY_PARAMS.find((item) => item === value);
}

async function loadDishOptions() {
    try {
        const result = await listDishes({ limit: 50 });
        return result.items.map((dish) => ({ name: dish.name, slug: dish.slug }));
    } catch {
        return [];
    }
}

export default async function RecipesPage(props: { params: LocaleParams; searchParams: Promise<SearchParams> }) {
    await resolveLocale(props.params);
    const [t, tLayout] = await Promise.all([getTranslations('recipes'), getTranslations('layout')]);
    const params = await props.searchParams;
    const difficulty = getDifficulty(params);
    const dish = getSlug(params, 'dish');
    const page = getPage(params);

    const [result, dishes] = await Promise.all([
        listRecipes({ difficulty, dish, page, limit: PAGE_SIZE }),
        loadDishOptions(),
    ]);
    const hasFilters = Boolean(difficulty || dish);

    return (
        <Container className="pb-24">
            <header className="flex flex-col gap-3 pt-6 pb-5 md:pt-14 md:pb-10">
                <Breadcrumb
                    items={[{ label: tLayout('nav.home'), href: '/' }, { label: tLayout('nav.recipes') }]}
                    className="hidden md:block"
                />
                <h1 className="font-serif text-heading-s text-ink md:text-heading">{t('list.title')}</h1>
            </header>

            <section aria-labelledby="ket-qua-cong-thuc" className="flex flex-col gap-6">
                <h2 id="ket-qua-cong-thuc" className="sr-only">
                    {t('list.results')}
                </h2>
                <RecipeFilters dishes={dishes} difficulty={difficulty} dish={dish} />
                <p className="flex items-baseline gap-2">
                    <span className="text-lg/[26px] font-semibold text-ink">
                        {t('list.count', { count: result.total })}
                    </span>
                    {hasFilters ? (
                        <span className="text-sm/[22px] text-ink-muted">
                            {t('list.matching', { count: result.total })}
                        </span>
                    ) : null}
                </p>

                {result.items.length > 0 ? (
                    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
                        {result.items.map((recipe) => (
                            <li key={recipe.slug}>
                                <RecipeCard recipe={recipe} headingLevel="h3" />
                            </li>
                        ))}
                    </ul>
                ) : (
                    <EmptyState title={t('list.emptyTitle')}>
                        {hasFilters ? t('list.emptyFiltered') : t('list.emptyAll')}
                    </EmptyState>
                )}

                <Pagination
                    page={page}
                    total={result.total}
                    limit={PAGE_SIZE}
                    basePath={LIST_PATH}
                    query={{ difficulty, dish }}
                />
            </section>
        </Container>
    );
}

// Seasonal dishes page: season switcher driven by ?mua= and the dishes at their best in the chosen season
import { Leaf } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { pageMetadata } from '@/components/seo/page-metadata';
import { Container } from '@/components/ui/container';
import { FoodImage } from '@/components/ui/food-image';
import { EmptyState } from '@/components/ui/states';
import { resolveLocale, type LocaleParams } from '@/i18n/locale';
import { Link } from '@/i18n/navigation';
import { getSeason, listSeasons } from '@/lib/api/public';
import { formatBestMonths } from '@/lib/format';
import { getSlug, type SearchParams } from '@/lib/search-params';
import { DishCard } from '../mon-an/_components/dish-card';
import {
    currentSeasonSlug,
    lowerLabel,
    monthRangeText,
    seasonHeadline,
    seasonLabel,
    seasonName,
    sharedMonthRange,
} from './season';

export const dynamic = 'force-dynamic';

const PATH = '/mon-theo-mua';

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
    const locale = await resolveLocale(params);
    const t = await getTranslations({ locale, namespace: 'seasons.meta' });
    return pageMetadata({ title: t('title'), description: t('description'), path: PATH, locale });
}

export default async function SeasonPage(props: { params: LocaleParams; searchParams: Promise<SearchParams> }) {
    const locale = await resolveLocale(props.params);
    const t = await getTranslations('seasons');
    const params = await props.searchParams;
    const seasons = await listSeasons();
    const requested = getSlug(params, 'mua');
    const current = currentSeasonSlug(new Date());
    const chosen =
        seasons.find((season) => season.slug === requested) ??
        seasons.find((season) => season.slug === current) ??
        seasons[0];

    if (!chosen) {
        return (
            <Container className="py-16">
                <h1 className="mb-8 font-serif text-heading-s text-ink md:text-heading">{t('title')}</h1>
                <EmptyState title={t('noSeasons.title')}>{t('noSeasons.message')}</EmptyState>
            </Container>
        );
    }

    const season = await getSeason(chosen.slug);
    const dishes = season?.dishes ?? [];
    const label = seasonLabel(chosen, t);
    const lower = lowerLabel(label, locale);
    const range = sharedMonthRange(dishes.map((item) => item.bestMonths));
    const months = range ? monthRangeText(range, locale, t) : null;
    const heroDish = dishes[0]?.dish;

    return (
        <>
            <section aria-labelledby="mua-tieu-de">
                <Container className="flex flex-col gap-10 pt-4 pb-5 md:flex-row md:items-center md:justify-between md:gap-16 md:py-16 lg:py-[72px]">
                    <div className="flex max-w-[696px] flex-col gap-2.5 md:gap-5">
                        <p className="text-eyebrow font-medium text-ink-brand uppercase">{t('eyebrow')}</p>
                        <h1
                            id="mua-tieu-de"
                            className="font-serif text-heading-s text-ink md:text-display-s lg:text-display"
                        >
                            {seasonHeadline(chosen, t)}
                        </h1>
                        <nav aria-label={t('picker')}>
                            <ul className="flex flex-wrap gap-2">
                                {seasons.map((item) => {
                                    const active = item.slug === chosen.slug;
                                    return (
                                        <li key={item.slug}>
                                            <Link
                                                href={`${PATH}?mua=${encodeURIComponent(item.slug)}`}
                                                aria-current={active ? 'page' : undefined}
                                                className={`inline-flex items-center justify-center rounded-full px-[18px] py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand md:px-8 md:py-4 md:text-lg/[26px] ${
                                                    active
                                                        ? 'bg-brand text-ink-inverse hover:bg-brand-hover'
                                                        : 'border border-line-strong bg-surface text-ink hover:bg-muted'
                                                }`}
                                            >
                                                {seasonName(item, t)}
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </nav>
                    </div>
                    {heroDish ? (
                        <div className="hidden w-full max-w-[440px] shrink-0 md:block">
                            <FoodImage
                                src={heroDish.image}
                                alt={heroDish.name}
                                priority
                                sizes="440px"
                                className="h-80 w-full rounded-3xl"
                            />
                        </div>
                    ) : null}
                </Container>
            </section>

            <Container className="flex flex-col gap-6 pb-9 md:gap-8 md:pt-16 md:pb-24">
                {dishes.length > 0 ? (
                    <>
                        <p className="inline-flex items-center gap-1.5 self-start rounded-2xl bg-muted px-3 py-[7px] text-xs font-medium tracking-[0.2px] text-ink-secondary md:gap-3 md:bg-accent-subtle md:px-5 md:py-3.5 md:text-sm md:font-semibold md:tracking-normal md:text-ink-brand">
                            <Leaf aria-hidden="true" className="size-3.5 md:size-5" />
                            <span>
                                {t('summary.count', { count: dishes.length })}
                                <span className="hidden md:inline"> {t('summary.fit', { season: lower })}</span>
                                {months ? ` · ${months}` : null}
                            </span>
                        </p>
                        <ul className="grid grid-cols-2 gap-3.5 md:grid-cols-3 md:gap-x-6 md:gap-y-8 lg:grid-cols-4">
                            {dishes.map((item) => (
                                <li key={item.dish.slug}>
                                    <DishCard
                                        name={item.dish.name}
                                        slug={item.dish.slug}
                                        image={item.dish.image}
                                        label={formatBestMonths(item.bestMonths, locale) ?? label}
                                    />
                                </li>
                            ))}
                        </ul>
                    </>
                ) : (
                    <EmptyState title={t('empty.title', { season: lower })}>
                        {t.rich('empty.message', {
                            link: (chunks) => (
                                <Link href="/mon-an" className="font-semibold text-ink-brand underline">
                                    {chunks}
                                </Link>
                            ),
                        })}
                    </EmptyState>
                )}
            </Container>
        </>
    );
}

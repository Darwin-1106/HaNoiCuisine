// Itinerary list: features the first itinerary with its stops, then lists the rest with pagination
import type { Metadata } from 'next';
import { ArrowRight, Clock, Route } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { pageMetadata } from '@/components/seo/page-metadata';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/states';
import { contentLang } from '@/i18n/content';
import { resolveLocale, type LocaleParams } from '@/i18n/locale';
import { Link } from '@/i18n/navigation';
import { getItinerary, listItineraries } from '@/lib/api/public';
import type { ItineraryDetail, ItinerarySummary } from '@/lib/api/types';
import { getPage, type SearchParams } from '@/lib/search-params';
import { StatPill } from './_components/stat-pill';
import { stopWhen, timeRange } from './_lib/itinerary';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
    const locale = await resolveLocale(params);
    const t = await getTranslations({ locale, namespace: 'itineraries.meta' });
    return pageMetadata({ title: t('title'), description: t('description'), path: '/lo-trinh', locale });
}

const PAGE_SIZE = 12;

const titleLink =
    'rounded-sm after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

function itineraryHref(slug: string): string {
    return `/lo-trinh/${encodeURIComponent(slug)}`;
}

function FeaturedItinerary({ summary, detail }: { summary: ItinerarySummary; detail: ItineraryDetail | null }) {
    const t = useTranslations('itineraries');
    const locale = useLocale();
    const range = detail ? timeRange(detail.stops) : null;
    const stopCount = detail ? detail.stops.length : summary.stopCount;
    const lang = contentLang(locale);

    return (
        <section
            aria-labelledby="lo-trinh-noi-bat"
            className="grid gap-6 rounded-3xl border border-line bg-surface p-5 shadow-raised md:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12"
        >
            <div className="flex flex-col items-start gap-4">
                <p className="text-eyebrow font-medium text-ink-brand uppercase">{t('list.featured')}</p>
                <h2 id="lo-trinh-noi-bat" lang={lang} className="font-serif text-heading-s text-ink">
                    {summary.title}
                </h2>
                {summary.description ? (
                    <p lang={lang} className="text-base/[26px] text-ink-secondary">
                        {summary.description}
                    </p>
                ) : null}
                <ul className="flex flex-wrap gap-2 md:gap-3">
                    <StatPill icon={Route} label={t('stats.stopsLabel')}>
                        {t('stats.stops', { count: stopCount })}
                    </StatPill>
                    {range ? (
                        <StatPill icon={Clock} label={t('stats.timeLabel')}>
                            {range}
                        </StatPill>
                    ) : null}
                </ul>
                <Link href={itineraryHref(summary.slug)} className={buttonClasses('primary', 'md', 'mt-2')}>
                    {t('list.view')}
                    <ArrowRight aria-hidden="true" size={16} />
                </Link>
            </div>
            {detail && detail.stops.length > 0 ? (
                <ol aria-label={t('detail.stops')} className="flex flex-col gap-3 self-center">
                    {detail.stops.map((stop, index) => {
                        const name = stop.restaurant?.name ?? stop.dish?.name ?? stop.note;
                        return (
                            <li key={stop.orderNo} className="flex items-center gap-3">
                                <span
                                    aria-hidden="true"
                                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-ink-inverse"
                                >
                                    {index + 1}
                                </span>
                                <span className="flex min-w-0 flex-col">
                                    <span className="text-eyebrow font-medium text-ink-brand uppercase">
                                        {stopWhen(stop, locale)}
                                    </span>
                                    {name ? (
                                        <span lang={lang} className="truncate font-serif text-title text-ink">
                                            {name}
                                        </span>
                                    ) : null}
                                </span>
                            </li>
                        );
                    })}
                </ol>
            ) : null}
        </section>
    );
}

function ItineraryCard({ itinerary }: { itinerary: ItinerarySummary }) {
    const t = useTranslations('itineraries.stats');
    const locale = useLocale();

    return (
        <li className="relative flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 shadow-card md:p-6">
            <h3 lang={contentLang(locale)} className="font-serif text-subheading text-ink">
                <Link href={itineraryHref(itinerary.slug)} className={titleLink}>
                    {itinerary.title}
                </Link>
            </h3>
            <p className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary">
                <Route aria-hidden="true" size={16} className="text-ink-brand" />
                {t('stops', { count: itinerary.stopCount })}
            </p>
        </li>
    );
}

export default async function ItinerariesPage(props: { params: LocaleParams; searchParams: Promise<SearchParams> }) {
    await resolveLocale(props.params);
    const t = await getTranslations('itineraries.list');
    const page = getPage(await props.searchParams);
    const data = await listItineraries({ page, limit: PAGE_SIZE });
    const [featured, ...rest] = page === 1 ? data.items : [];
    const others = page === 1 ? rest : data.items;
    const featuredDetail = featured ? await getItinerary(featured.slug) : null;

    return (
        <Container className="pb-16 md:pb-24">
            <PageHeader eyebrow={t('eyebrow')} title={t('title')} lead={t('lead')} />

            {data.items.length === 0 ? (
                data.total === 0 ? (
                    <EmptyState title={t('emptyTitle')}>{t('emptyMessage')}</EmptyState>
                ) : (
                    <EmptyState title={t('pastEnd')}>
                        <Link
                            href="/lo-trinh"
                            className="rounded-sm text-ink-brand underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                            {t('firstPage')}
                        </Link>
                    </EmptyState>
                )
            ) : (
                <div className="flex flex-col gap-12">
                    {featured ? <FeaturedItinerary summary={featured} detail={featuredDetail} /> : null}
                    {others.length > 0 ? (
                        <section aria-labelledby="tat-ca-lo-trinh" className="flex flex-col gap-6">
                            <h2 id="tat-ca-lo-trinh" className="font-serif text-heading-s text-ink">
                                {featured ? t('others') : t('all')}
                            </h2>
                            <ul className="grid gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
                                {others.map((itinerary) => (
                                    <ItineraryCard key={itinerary.slug} itinerary={itinerary} />
                                ))}
                            </ul>
                        </section>
                    ) : null}
                </div>
            )}

            <Pagination page={data.page} total={data.total} limit={data.limit} basePath="/lo-trinh" />
        </Container>
    );
}

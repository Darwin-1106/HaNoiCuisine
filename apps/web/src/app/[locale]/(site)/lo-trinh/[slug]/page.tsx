// Itinerary detail: title, stop count and time range, the ordered stops and an interactive route map
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Clock, Route } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { NOINDEX, pageMetadata } from '@/components/seo/page-metadata';
import { Container } from '@/components/ui/container';
import { contentLang } from '@/i18n/content';
import { resolveLocale } from '@/i18n/locale';
import { Link } from '@/i18n/navigation';
import { getItinerary } from '@/lib/api/public';
import { getSlug } from '@/lib/search-params';
import { StatPill } from '../_components/stat-pill';
import { StopList } from '../_components/stop-list';
import { RouteMapCard } from '../_components/route-map-card';
import { timeRange, toMapPoints } from '../_lib/itinerary';
import { readMapTiles } from '../_lib/map-tiles';

export const dynamic = 'force-dynamic';

const crumbLink =
    'rounded-sm hover:text-ink-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

type Props = { params: Promise<{ locale: string; slug: string }> };

async function loadItinerary(params: Props['params']) {
    const slug = getSlug(await params, 'slug');
    return slug ? getItinerary(slug) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const locale = await resolveLocale(params);
    const t = await getTranslations({ locale, namespace: 'itineraries.meta' });
    const itinerary = await loadItinerary(params);
    if (!itinerary) {
        return { title: t('notFound'), robots: NOINDEX };
    }
    return pageMetadata({
        title: itinerary.title,
        description: itinerary.description ?? t('fallbackDescription', { count: itinerary.stops.length }),
        path: `/lo-trinh/${encodeURIComponent(itinerary.slug)}`,
        locale,
    });
}

export default async function ItineraryPage({ params }: Props) {
    const locale = await resolveLocale(params);
    const itinerary = await loadItinerary(params);
    if (!itinerary) {
        notFound();
    }
    const [t, tCommon, tLayout] = await Promise.all([
        getTranslations('itineraries'),
        getTranslations('common'),
        getTranslations('layout.nav'),
    ]);

    const { stops } = itinerary;
    const range = timeRange(stops);
    const points = toMapPoints(stops, locale);
    const tiles = points.length > 0 ? readMapTiles() : null;

    return (
        <Container>
            <header className="flex flex-col gap-3 pt-6 pb-6 md:gap-4 md:pt-14 md:pb-10">
                <nav aria-label={tCommon('breadcrumb')} className="hidden md:block">
                    <ol className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-[0.2px] text-ink-secondary">
                        <li>
                            <Link href="/" className={crumbLink}>
                                {tLayout('home')}
                            </Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li>
                            <Link href="/lo-trinh" className={crumbLink}>
                                {t('detail.breadcrumb')}
                            </Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page" lang={contentLang(locale)}>
                            {itinerary.title}
                        </li>
                    </ol>
                </nav>
                <p className="text-eyebrow font-medium text-ink-brand uppercase md:hidden">{t('detail.breadcrumb')}</p>
                <h1 lang={contentLang(locale)} className="font-serif text-heading-s text-ink md:text-heading">
                    {itinerary.title}
                </h1>
                {itinerary.description ? (
                    <p lang={contentLang(locale)} className="max-w-2xl text-base/[26px] text-ink-secondary">
                        {itinerary.description}
                    </p>
                ) : null}
                <ul className="flex flex-wrap gap-2 md:gap-3">
                    <StatPill icon={Route} label={t('stats.stopsLabel')}>
                        {t('stats.stops', { count: stops.length })}
                    </StatPill>
                    {range ? (
                        <StatPill icon={Clock} label={t('stats.timeLabel')}>
                            {range}
                        </StatPill>
                    ) : null}
                </ul>
            </header>

            <div
                className={`grid gap-6 pb-16 md:pb-24 lg:gap-12 ${tiles ? 'lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start' : ''}`}
            >
                <section aria-labelledby="cac-diem-dung">
                    <h2 id="cac-diem-dung" className="sr-only">
                        {t('detail.stops')}
                    </h2>
                    {stops.length > 0 ? (
                        <StopList stops={stops} />
                    ) : (
                        <p className="text-base/[26px] text-ink-secondary">{t('detail.noStops')}</p>
                    )}
                </section>
                {tiles ? (
                    <div className="order-first lg:order-none">
                        <RouteMapCard points={points} stopCount={stops.length} tiles={tiles} />
                    </div>
                ) : null}
            </div>
        </Container>
    );
}

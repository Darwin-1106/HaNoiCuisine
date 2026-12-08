// Itinerary detail: title, stop count and time range, the ordered stops and an interactive route map
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Clock, Route } from 'lucide-react';
import { NOINDEX, pageMetadata } from '@/components/seo/page-metadata';
import { Container } from '@/components/ui/container';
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

type Props = { params: Promise<{ slug: string }> };

async function loadItinerary(params: Props['params']) {
    const slug = getSlug(await params, 'slug');
    return slug ? getItinerary(slug) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const itinerary = await loadItinerary(params);
    if (!itinerary) {
        return { title: 'Không tìm thấy lộ trình', robots: NOINDEX };
    }
    return pageMetadata({
        title: itinerary.title,
        description: itinerary.description ?? `Lộ trình ăn uống ${itinerary.stops.length} điểm dừng ở Hà Nội.`,
        path: `/lo-trinh/${encodeURIComponent(itinerary.slug)}`,
    });
}

export default async function ItineraryPage({ params }: Props) {
    const itinerary = await loadItinerary(params);
    if (!itinerary) {
        notFound();
    }

    const { stops } = itinerary;
    const range = timeRange(stops);
    const points = toMapPoints(stops);
    const tiles = points.length > 0 ? readMapTiles() : null;

    return (
        <Container>
            <header className="flex flex-col gap-3 pt-6 pb-6 md:gap-4 md:pt-14 md:pb-10">
                <nav aria-label="Đường dẫn" className="hidden md:block">
                    <ol className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-[0.2px] text-ink-secondary">
                        <li>
                            <Link href="/" className={crumbLink}>
                                Trang chủ
                            </Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li>
                            <Link href="/lo-trinh" className={crumbLink}>
                                Lộ trình
                            </Link>
                        </li>
                        <li aria-hidden="true">/</li>
                        <li aria-current="page">{itinerary.title}</li>
                    </ol>
                </nav>
                <p className="text-eyebrow font-medium text-ink-brand uppercase md:hidden">Lộ trình</p>
                <h1 className="font-serif text-heading-s text-ink md:text-heading">{itinerary.title}</h1>
                {itinerary.description ? (
                    <p className="max-w-2xl text-base/[26px] text-ink-secondary">{itinerary.description}</p>
                ) : null}
                <ul className="flex flex-wrap gap-2 md:gap-3">
                    <StatPill icon={Route} label="Số điểm dừng">
                        {`${stops.length} điểm dừng`}
                    </StatPill>
                    {range ? (
                        <StatPill icon={Clock} label="Thời gian">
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
                        Các điểm dừng
                    </h2>
                    {stops.length > 0 ? (
                        <StopList stops={stops} />
                    ) : (
                        <p className="text-base/[26px] text-ink-secondary">Lộ trình này chưa có điểm dừng.</p>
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

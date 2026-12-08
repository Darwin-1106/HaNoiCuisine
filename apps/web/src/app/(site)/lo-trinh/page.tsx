// Itinerary list: features the first itinerary with its stops, then lists the rest with pagination
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Clock, Route } from 'lucide-react';
import { pageMetadata } from '@/components/seo/page-metadata';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/states';
import { getItinerary, listItineraries } from '@/lib/api/public';
import type { ItineraryDetail, ItinerarySummary } from '@/lib/api/types';
import { getPage, type SearchParams } from '@/lib/search-params';
import { StatPill } from './_components/stat-pill';
import { stopWhen, timeRange } from './_lib/itinerary';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
    return pageMetadata({
        title: 'Lộ trình ăn uống',
        description: 'Lộ trình ăn uống trong ngày ở Hà Nội: ăn gì, ở đâu, theo từng buổi.',
        path: '/lo-trinh',
    });
}

const PAGE_SIZE = 12;

const titleLink =
    'rounded-sm after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

function itineraryHref(slug: string): string {
    return `/lo-trinh/${encodeURIComponent(slug)}`;
}

function FeaturedItinerary({ summary, detail }: { summary: ItinerarySummary; detail: ItineraryDetail | null }) {
    const range = detail ? timeRange(detail.stops) : null;
    const stopCount = detail ? detail.stops.length : summary.stopCount;

    return (
        <section
            aria-labelledby="lo-trinh-noi-bat"
            className="grid gap-6 rounded-3xl border border-line bg-surface p-5 shadow-raised md:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12"
        >
            <div className="flex flex-col items-start gap-4">
                <p className="text-eyebrow font-medium text-ink-brand uppercase">Lộ trình nổi bật</p>
                <h2 id="lo-trinh-noi-bat" className="font-serif text-heading-s text-ink">
                    {summary.title}
                </h2>
                {summary.description ? (
                    <p className="text-base/[26px] text-ink-secondary">{summary.description}</p>
                ) : null}
                <ul className="flex flex-wrap gap-2 md:gap-3">
                    <StatPill icon={Route} label="Số điểm dừng">{`${stopCount} điểm dừng`}</StatPill>
                    {range ? (
                        <StatPill icon={Clock} label="Thời gian">
                            {range}
                        </StatPill>
                    ) : null}
                </ul>
                <Link href={itineraryHref(summary.slug)} className={buttonClasses('primary', 'md', 'mt-2')}>
                    Xem lộ trình
                    <ArrowRight aria-hidden="true" size={16} />
                </Link>
            </div>
            {detail && detail.stops.length > 0 ? (
                <ol aria-label="Các điểm dừng" className="flex flex-col gap-3 self-center">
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
                                        {stopWhen(stop)}
                                    </span>
                                    {name ? (
                                        <span className="truncate font-serif text-title text-ink">{name}</span>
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
    return (
        <li className="relative flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 shadow-card md:p-6">
            <h3 className="font-serif text-subheading text-ink">
                <Link href={itineraryHref(itinerary.slug)} className={titleLink}>
                    {itinerary.title}
                </Link>
            </h3>
            <p className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary">
                <Route aria-hidden="true" size={16} className="text-ink-brand" />
                {itinerary.stopCount} điểm dừng
            </p>
        </li>
    );
}

export default async function ItinerariesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const page = getPage(await searchParams);
    const data = await listItineraries({ page, limit: PAGE_SIZE });
    const [featured, ...rest] = page === 1 ? data.items : [];
    const others = page === 1 ? rest : data.items;
    const featuredDetail = featured ? await getItinerary(featured.slug) : null;

    return (
        <Container className="pb-16 md:pb-24">
            <PageHeader eyebrow="Lộ trình" title="Lộ trình ăn uống" lead="Ăn gì, ở đâu, theo từng buổi trong ngày." />

            {data.items.length === 0 ? (
                data.total === 0 ? (
                    <EmptyState title="Chưa có lộ trình nào">Các lộ trình mới sẽ sớm được cập nhật.</EmptyState>
                ) : (
                    <EmptyState title="Trang này không có lộ trình">
                        <Link
                            href="/lo-trinh"
                            className="rounded-sm text-ink-brand underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                            Về trang đầu
                        </Link>
                    </EmptyState>
                )
            ) : (
                <div className="flex flex-col gap-12">
                    {featured ? <FeaturedItinerary summary={featured} detail={featuredDetail} /> : null}
                    {others.length > 0 ? (
                        <section aria-labelledby="tat-ca-lo-trinh" className="flex flex-col gap-6">
                            <h2 id="tat-ca-lo-trinh" className="font-serif text-heading-s text-ink">
                                {featured ? 'Lộ trình khác' : 'Tất cả lộ trình'}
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

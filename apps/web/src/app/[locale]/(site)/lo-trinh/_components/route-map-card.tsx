// Raised card holding the itinerary map, its heading and a note about stops without a location
import { useTranslations } from 'next-intl';
import type { MapPoint } from '../_lib/itinerary';
import type { MapTiles } from '../_lib/map-tiles';
import { RouteMapLoader } from './route-map-loader';

type RouteMapCardProps = { points: MapPoint[]; stopCount: number; tiles: MapTiles };

export function RouteMapCard({ points, stopCount, tiles }: RouteMapCardProps) {
    const t = useTranslations('itineraries.map');
    const missing = stopCount - points.length;

    return (
        <section
            aria-labelledby="ban-do-lo-trinh"
            className="flex flex-col gap-3 md:gap-4 md:rounded-3xl md:border md:border-line md:bg-surface md:p-5 md:shadow-raised lg:sticky lg:top-6"
        >
            <div className="isolate h-[420px] overflow-hidden rounded-2xl bg-muted">
                <RouteMapLoader points={points} tileUrl={tiles.url} attribution={tiles.attribution} />
            </div>
            <div className="flex flex-col gap-1 px-1">
                <h2 id="ban-do-lo-trinh" className="text-lg/[26px] font-semibold text-ink max-md:sr-only">
                    {t('title')}
                </h2>
                {missing > 0 ? (
                    <p className="text-sm/[22px] text-ink-secondary">{t('missing', { count: missing })}</p>
                ) : null}
            </div>
        </section>
    );
}

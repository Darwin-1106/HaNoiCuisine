// Client-only loader for the Leaflet route map, with a quiet placeholder while the map code downloads
'use client';

import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';

function MapLoading() {
    const t = useTranslations('itineraries.map');

    return (
        <div role="status" className="h-full w-full bg-muted motion-safe:animate-pulse">
            <span className="sr-only">{t('loading')}</span>
        </div>
    );
}

export const RouteMapLoader = dynamic(() => import('./route-map'), {
    ssr: false,
    loading: () => <MapLoading />,
});

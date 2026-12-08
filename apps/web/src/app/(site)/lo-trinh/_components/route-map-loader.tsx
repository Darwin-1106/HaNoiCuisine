// Client-only loader for the Leaflet route map, with a quiet placeholder while the map code downloads
'use client';

import dynamic from 'next/dynamic';

export const RouteMapLoader = dynamic(() => import('./route-map'), {
    ssr: false,
    loading: () => (
        <div role="status" className="h-full w-full bg-muted motion-safe:animate-pulse">
            <span className="sr-only">Đang tải bản đồ…</span>
        </div>
    ),
});

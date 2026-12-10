// Interactive Leaflet map of the itinerary with numbered, keyboard-accessible stop markers and popups
'use client';

import 'leaflet/dist/leaflet.css';
import '../lo-trinh.css';
import {
    divIcon,
    latLngBounds,
    type LeafletEvent,
    type Map as LeafletMap,
    type Marker as LeafletMarker,
} from 'leaflet';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer } from 'react-leaflet';
import type { MapPoint } from '../_lib/itinerary';

export type RouteMapProps = { points: MapPoint[]; tileUrl: string; attribution: string };

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

const ROUTE_STYLE = { className: 'lo-trinh-route' };

export function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

function pinIcon(number: number) {
    return divIcon({
        className: 'lo-trinh-pin',
        html: `<span aria-hidden="true">${Math.trunc(number)}</span>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -18],
    });
}

function onMarkerAdd(label: string) {
    return (event: LeafletEvent) => {
        const marker = event.target as LeafletMarker;
        const element = marker.getElement();
        if (!element) {
            return;
        }
        element.setAttribute('aria-label', label);
        if (element.dataset.keyboard === 'on') {
            return;
        }
        element.dataset.keyboard = 'on';
        element.addEventListener('keydown', (keyEvent) => {
            if (keyEvent.key === 'Enter') {
                keyEvent.preventDefault();
                marker.openPopup();
            } else if (keyEvent.key === ' ') {
                keyEvent.preventDefault();
                marker.togglePopup();
            }
        });
    };
}

export default function RouteMap({ points, tileUrl, attribution }: RouteMapProps) {
    const t = useTranslations('itineraries.map');
    const regionLabel = t('region');
    const [map, setMap] = useState<LeafletMap | null>(null);

    useEffect(() => {
        if (!map) {
            return;
        }
        const container = map.getContainer();
        container.setAttribute('role', 'region');
        container.setAttribute('aria-label', regionLabel);
    }, [map, regionLabel]);

    const positions = useMemo(() => points.map((point) => point.position), [points]);
    const markers = useMemo(
        () =>
            points.map((point) => {
                const label = t('marker', { number: point.number, name: point.name });
                return { point, label, icon: pinIcon(point.number), handlers: { add: onMarkerAdd(label) } };
            }),
        [points, t],
    );
    const view =
        positions.length > 1
            ? { bounds: latLngBounds(positions), boundsOptions: { padding: [40, 40] as [number, number], maxZoom: 16 } }
            : { center: positions[0], zoom: 16 };

    return (
        <MapContainer {...view} ref={setMap} scrollWheelZoom={false} className="lo-trinh-map h-full w-full">
            <TileLayer url={tileUrl} attribution={escapeHtml(attribution)} />
            {positions.length > 1 ? (
                <Polyline positions={positions} interactive={false} pathOptions={ROUTE_STYLE} />
            ) : null}
            {markers.map(({ point, label, icon, handlers }) => (
                <Marker key={point.number} position={point.position} icon={icon} title={label} eventHandlers={handlers}>
                    <Popup>
                        <p className="text-sm font-semibold text-ink">
                            {point.number}. {point.name}
                        </p>
                        <p className="text-xs font-medium tracking-[0.2px] text-ink-brand">{point.when}</p>
                        <p className="text-xs tracking-[0.2px] text-ink-secondary">{point.address}</p>
                    </Popup>
                </Marker>
            ))}
        </MapContainer>
    );
}

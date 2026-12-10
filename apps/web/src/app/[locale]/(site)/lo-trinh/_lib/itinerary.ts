// Itinerary display helpers: slot labels, stop times, the day's time range and map points from stops
import { createTranslator, type Locale } from 'next-intl';
import en from '@/i18n/messages/en/itineraries.json';
import vi from '@/i18n/messages/vi/itineraries.json';
import { toCoordinates } from '@/lib/format';
import type { ItineraryStop, TimeSlot } from '@/lib/api/types';

export type MapPoint = {
    number: number;
    position: [number, number];
    name: string;
    address: string;
    when: string;
};

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const CATALOGS: Record<Locale, typeof vi> = { vi, en };

function slotTranslator(locale: Locale) {
    return createTranslator({ locale, messages: { itineraries: CATALOGS[locale] }, namespace: 'itineraries.slot' });
}

export function slotLabel(slot: TimeSlot, locale: Locale): string {
    return slotTranslator(locale)(slot);
}

export function formatStartTime(value: string | null): string | null {
    const match = value ? TIME_PATTERN.exec(value.trim()) : null;
    return match ? `${Number(match[1])}:${match[2]}` : null;
}

export function stopWhen(stop: ItineraryStop, locale: Locale): string {
    const time = formatStartTime(stop.startTime);
    const slot = slotLabel(stop.timeSlot, locale);
    return time ? `${slot} · ${time}` : slot;
}

export function timeRange(stops: ItineraryStop[]): string | null {
    const times = stops.map((stop) => formatStartTime(stop.startTime)).filter((time) => time !== null);
    if (times.length === 0) {
        return null;
    }
    const first = times[0];
    const last = times[times.length - 1];
    return first === last ? first : `${first} – ${last}`;
}

export function stopAddress(restaurant: NonNullable<ItineraryStop['restaurant']>): string {
    return `${restaurant.address}, ${restaurant.district.name}`;
}

export function toMapPoints(stops: ItineraryStop[], locale: Locale): MapPoint[] {
    return stops.flatMap((stop, index) => {
        const restaurant = stop.restaurant;
        const position = restaurant ? toCoordinates(restaurant.lat, restaurant.lng) : null;
        if (!restaurant || !position) {
            return [];
        }
        return [
            {
                number: index + 1,
                position,
                name: restaurant.name,
                address: stopAddress(restaurant),
                when: stopWhen(stop, locale),
            },
        ];
    });
}

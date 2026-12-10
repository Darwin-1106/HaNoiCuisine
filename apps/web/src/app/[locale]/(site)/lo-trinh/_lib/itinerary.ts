// Itinerary display helpers: slot labels, stop times, the day's time range and map points from stops
import { TIME_SLOT_LABELS, toCoordinates } from '@/lib/format';
import type { ItineraryStop, TimeSlot } from '@/lib/api/types';

export type MapPoint = {
    number: number;
    position: [number, number];
    name: string;
    address: string;
    when: string;
};

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function slotLabel(slot: TimeSlot): string {
    return `Buổi ${TIME_SLOT_LABELS[slot].toLocaleLowerCase('vi-VN')}`;
}

export function formatStartTime(value: string | null): string | null {
    const match = value ? TIME_PATTERN.exec(value.trim()) : null;
    return match ? `${Number(match[1])}:${match[2]}` : null;
}

export function stopWhen(stop: ItineraryStop): string {
    const time = formatStartTime(stop.startTime);
    return time ? `${slotLabel(stop.timeSlot)} · ${time}` : slotLabel(stop.timeSlot);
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

export function toMapPoints(stops: ItineraryStop[]): MapPoint[] {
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
                when: stopWhen(stop),
            },
        ];
    });
}

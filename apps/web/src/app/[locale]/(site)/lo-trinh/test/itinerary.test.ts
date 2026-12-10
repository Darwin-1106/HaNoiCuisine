// Itinerary helper tests: slot labels in both locales, start times, time range and map points from stops
import { describe, expect, it } from 'vitest';
import type { ItineraryStop } from '@/lib/api/types';
import { oneDay } from '@/test/fixtures';
import { formatStartTime, slotLabel, stopAddress, stopWhen, timeRange, toMapPoints } from '../_lib/itinerary';

const [morning, noteOnly] = oneDay.stops;

function stop(overrides: Partial<ItineraryStop>): ItineraryStop {
    return { ...noteOnly, ...overrides };
}

describe('slotLabel', () => {
    it('maps every time slot to its Vietnamese label', () => {
        expect(slotLabel('MORNING', 'vi')).toBe('Buổi sáng');
        expect(slotLabel('NOON', 'vi')).toBe('Buổi trưa');
        expect(slotLabel('AFTERNOON', 'vi')).toBe('Buổi chiều');
        expect(slotLabel('EVENING', 'vi')).toBe('Buổi tối');
    });

    it('maps every time slot to its English label', () => {
        expect(slotLabel('MORNING', 'en')).toBe('Morning');
        expect(slotLabel('NOON', 'en')).toBe('Noon');
        expect(slotLabel('AFTERNOON', 'en')).toBe('Afternoon');
        expect(slotLabel('EVENING', 'en')).toBe('Evening');
    });
});

describe('formatStartTime', () => {
    it('drops the leading zero of the hour like the design', () => {
        expect(formatStartTime('07:00')).toBe('7:00');
        expect(formatStartTime('19:30')).toBe('19:30');
        expect(formatStartTime(' 00:05 ')).toBe('0:05');
    });

    it('returns null for missing or malformed values', () => {
        expect(formatStartTime(null)).toBeNull();
        expect(formatStartTime('')).toBeNull();
        expect(formatStartTime('24:00')).toBeNull();
        expect(formatStartTime('7:00')).toBeNull();
        expect(formatStartTime('07:60')).toBeNull();
        expect(formatStartTime('<b>')).toBeNull();
    });
});

describe('stopWhen', () => {
    it('joins the slot label and the time when there is a time', () => {
        expect(stopWhen(morning, 'vi')).toBe('Buổi sáng · 7:00');
        expect(stopWhen(morning, 'en')).toBe('Morning · 7:00');
    });

    it('falls back to the slot label alone', () => {
        expect(stopWhen(noteOnly, 'vi')).toBe('Buổi trưa');
        expect(stopWhen(noteOnly, 'en')).toBe('Noon');
    });
});

describe('timeRange', () => {
    it('uses the first and last stop that have a start time', () => {
        const stops = [
            stop({ startTime: null }),
            stop({ startTime: '07:00' }),
            stop({ startTime: '11:30' }),
            stop({ startTime: '21:00' }),
            stop({ startTime: null }),
        ];
        expect(timeRange(stops)).toBe('7:00 – 21:00');
    });

    it('shows a single time once', () => {
        expect(timeRange([stop({ startTime: '07:00' }), stop({ startTime: null })])).toBe('7:00');
    });

    it('returns null when no stop has a time', () => {
        expect(timeRange([stop({ startTime: null })])).toBeNull();
        expect(timeRange([])).toBeNull();
    });
});

describe('stopAddress', () => {
    it('appends the district name', () => {
        expect(stopAddress(morning.restaurant!)).toBe('13 Lò Đúc, Hai Bà Trưng');
    });
});

describe('toMapPoints', () => {
    it('keeps only stops whose restaurant has valid coordinates and numbers them by stop order', () => {
        const noCoords = stop({ restaurant: { ...morning.restaurant!, name: 'Không tọa độ', lat: null } });
        const badCoords = stop({ restaurant: { ...morning.restaurant!, name: 'Sai tọa độ', lat: 'abc' } });
        const evening = stop({
            timeSlot: 'EVENING',
            startTime: '19:00',
            restaurant: { ...morning.restaurant!, name: 'Cà phê Giảng', lat: '21.0331', lng: '105.8523' },
        });

        expect(toMapPoints([morning, noteOnly, noCoords, badCoords, evening], 'vi')).toEqual([
            {
                number: 1,
                position: [21.017, 105.856],
                name: 'Phở Thìn Lò Đúc',
                address: '13 Lò Đúc, Hai Bà Trưng',
                when: 'Buổi sáng · 7:00',
            },
            {
                number: 5,
                position: [21.0331, 105.8523],
                name: 'Cà phê Giảng',
                address: '13 Lò Đúc, Hai Bà Trưng',
                when: 'Buổi tối · 19:00',
            },
        ]);
    });

    it('labels the stop time in English', () => {
        expect(toMapPoints([morning], 'en')).toEqual([expect.objectContaining({ when: 'Morning · 7:00' })]);
    });
});

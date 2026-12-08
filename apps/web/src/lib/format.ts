// Vietnamese display helpers: prices, dates, time slots, difficulty, best months, ratings and coordinates
import type { Difficulty, TimeSlot } from './api/types';

const vnd = new Intl.NumberFormat('vi-VN');

export function formatPrice(value: number): string {
    return `${vnd.format(value)}đ`;
}

export function formatPriceRange(min: number | null, max: number | null): string | null {
    if (min !== null && max !== null) {
        return min === max ? formatPrice(min) : `${formatPrice(min)} – ${formatPrice(max)}`;
    }
    if (min !== null) {
        return `Từ ${formatPrice(min)}`;
    }
    if (max !== null) {
        return `Đến ${formatPrice(max)}`;
    }
    return null;
}

export function formatDate(iso: string): string {
    return new Intl.DateTimeFormat('vi-VN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Ho_Chi_Minh',
    }).format(new Date(iso));
}

export const TIME_SLOT_LABELS: Record<TimeSlot, string> = {
    MORNING: 'Sáng',
    NOON: 'Trưa',
    AFTERNOON: 'Chiều',
    EVENING: 'Tối',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
    EASY: 'Dễ',
    MEDIUM: 'Vừa',
    HARD: 'Khó',
};

export function formatBestMonths(bestMonths: string | null): string | null {
    if (!bestMonths) {
        return null;
    }
    const match = /^\s*(\d{1,2})\s*-\s*(\d{1,2})\s*$/.exec(bestMonths);
    return match ? `Tháng ${Number(match[1])} – ${Number(match[2])}` : bestMonths;
}

export function formatCookTime(minutes: number | null): string | null {
    if (minutes === null) {
        return null;
    }
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (hours === 0) {
        return `${rest} phút`;
    }
    return rest === 0 ? `${hours} giờ` : `${hours} giờ ${rest} phút`;
}

export function averageRating(ratings: number[]): number | null {
    if (ratings.length === 0) {
        return null;
    }
    return Math.round((ratings.reduce((sum, value) => sum + value, 0) / ratings.length) * 10) / 10;
}

export function toCoordinates(lat: string | null, lng: string | null): [number, number] | null {
    if (lat === null || lng === null) {
        return null;
    }
    const latitude = Number(lat);
    const longitude = Number(lng);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        return null;
    }
    if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
        return null;
    }
    return [latitude, longitude];
}

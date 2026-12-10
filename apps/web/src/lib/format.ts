// Locale-aware display helpers: prices, dates, time slots, difficulty, cook time, best months, scores and coordinates
import { createTranslator, type Locale } from 'next-intl';
import en from '@/i18n/messages/en/common.json';
import vi from '@/i18n/messages/vi/common.json';
import type { Difficulty, TimeSlot } from './api/types';

export const INTL_LOCALES: Record<Locale, string> = { vi: 'vi-VN', en: 'en-GB' };

export const TIME_ZONE = 'Asia/Ho_Chi_Minh';

const CATALOGS: Record<Locale, typeof vi> = { vi, en };

function createFormatTranslator(locale: Locale) {
    return createTranslator({ locale, messages: { common: CATALOGS[locale] }, namespace: 'common.format' });
}

const translators = new Map<Locale, ReturnType<typeof createFormatTranslator>>();

function formatT(locale: Locale) {
    let t = translators.get(locale);
    if (!t) {
        t = createFormatTranslator(locale);
        translators.set(locale, t);
    }
    return t;
}

export function formatPrice(value: number, locale: Locale): string {
    return formatT(locale)('price', { amount: new Intl.NumberFormat(INTL_LOCALES[locale]).format(value) });
}

export function formatPriceRange(min: number | null, max: number | null, locale: Locale): string | null {
    if (min !== null && max !== null) {
        return min === max ? formatPrice(min, locale) : `${formatPrice(min, locale)} – ${formatPrice(max, locale)}`;
    }
    if (min !== null) {
        return formatT(locale)('priceFrom', { price: formatPrice(min, locale) });
    }
    if (max !== null) {
        return formatT(locale)('priceTo', { price: formatPrice(max, locale) });
    }
    return null;
}

export function formatDate(iso: string, locale: Locale): string {
    return new Intl.DateTimeFormat(INTL_LOCALES[locale], {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: TIME_ZONE,
    }).format(new Date(iso));
}

export function formatScore(value: number, locale: Locale): string {
    return value.toLocaleString(INTL_LOCALES[locale], { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function timeSlotLabel(slot: TimeSlot, locale: Locale): string {
    return formatT(locale)(`timeSlot.${slot}`);
}

export function difficultyLabel(difficulty: Difficulty, locale: Locale): string {
    return formatT(locale)(`difficulty.${difficulty}`);
}

function monthName(month: number, locale: Locale): string {
    return new Intl.DateTimeFormat(INTL_LOCALES[locale], { month: 'long', timeZone: 'UTC' }).format(
        Date.UTC(2000, month - 1, 1),
    );
}

export function formatBestMonths(bestMonths: string | null, locale: Locale): string | null {
    if (!bestMonths) {
        return null;
    }
    const match = /^\s*(\d{1,2})\s*-\s*(\d{1,2})\s*$/.exec(bestMonths);
    const from = Number(match?.[1]);
    const to = Number(match?.[2]);
    if (!match || [from, to].some((month) => month < 1 || month > 12)) {
        return bestMonths;
    }
    return formatT(locale)('bestMonths', {
        from,
        to,
        fromName: monthName(from, locale),
        toName: monthName(to, locale),
    });
}

export function formatCookTime(minutes: number | null, locale: Locale): string | null {
    if (minutes === null) {
        return null;
    }
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    const t = formatT(locale);
    if (hours === 0) {
        return t('minutes', { minutes: rest });
    }
    return rest === 0 ? t('hours', { hours }) : t('hoursMinutes', { hours, minutes: rest });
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

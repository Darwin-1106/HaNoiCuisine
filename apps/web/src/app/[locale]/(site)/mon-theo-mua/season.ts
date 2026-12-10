// Season helpers: current season from the Hà Nội month, localized season names, labels, headlines and shared best months
import type { Locale } from 'next-intl';
import type { getTranslations } from 'next-intl/server';
import { INTL_LOCALES, TIME_ZONE } from '@/lib/format';

export type SeasonsTranslator = Awaited<ReturnType<typeof getTranslations<'seasons'>>>;

export type SeasonRef = { name: string; slug: string };

const SEASON_BY_MONTH: Record<number, KnownSeason> = {
    1: 'dong',
    2: 'xuan',
    3: 'xuan',
    4: 'xuan',
    5: 'ha',
    6: 'ha',
    7: 'ha',
    8: 'thu',
    9: 'thu',
    10: 'thu',
    11: 'dong',
    12: 'dong',
};

const KNOWN_SEASONS = ['xuan', 'ha', 'thu', 'dong'] as const;

type KnownSeason = (typeof KNOWN_SEASONS)[number];

function isKnownSeason(slug: string): slug is KnownSeason {
    return (KNOWN_SEASONS as readonly string[]).includes(slug);
}

export function hanoiMonth(date: Date): number {
    return Number(new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: TIME_ZONE }).format(date));
}

export function currentSeasonSlug(date: Date): string {
    return SEASON_BY_MONTH[hanoiMonth(date)];
}

export function seasonName(season: SeasonRef, t: SeasonsTranslator): string {
    return isKnownSeason(season.slug) ? t(`names.${season.slug}`) : season.name;
}

export function seasonLabel(season: SeasonRef, t: SeasonsTranslator): string {
    if (isKnownSeason(season.slug)) {
        return t(`labels.${season.slug}`);
    }
    return t('label', { name: season.name, lower: season.name.toLocaleLowerCase('vi-VN') });
}

export function seasonHeadline(season: SeasonRef, t: SeasonsTranslator): string {
    if (isKnownSeason(season.slug)) {
        return t(`headlines.${season.slug}`);
    }
    return t('headline', { label: seasonLabel(season, t) });
}

export function lowerLabel(label: string, locale: Locale): string {
    return label.toLocaleLowerCase(INTL_LOCALES[locale]);
}

export type MonthRange = { from: number; to: number };

export function sharedMonthRange(bestMonths: Array<string | null>): MonthRange | null {
    const unique = new Set(bestMonths);
    if (unique.size !== 1) {
        return null;
    }
    const match = /^\s*(\d{1,2})\s*-\s*(\d{1,2})\s*$/.exec(bestMonths[0] ?? '');
    const from = Number(match?.[1]);
    const to = Number(match?.[2]);
    if (!match || [from, to].some((month) => month < 1 || month > 12)) {
        return null;
    }
    return { from, to };
}

export function monthName(month: number, locale: Locale): string {
    return new Intl.DateTimeFormat(INTL_LOCALES[locale], { month: 'long', timeZone: 'UTC' }).format(
        Date.UTC(2000, month - 1, 1),
    );
}

export function monthRangeText(range: MonthRange, locale: Locale, t: SeasonsTranslator): string {
    return t('summary.months', {
        from: range.from,
        to: range.to,
        fromName: monthName(range.from, locale),
        toName: monthName(range.to, locale),
    });
}

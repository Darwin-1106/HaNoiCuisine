// Home page helpers: current Hà Nội season, initial dish pick, translated season labels and dish links
import type { useTranslations } from 'next-intl';
import type { DishSummary } from '@/lib/api/types';

export type HomeDish = Pick<DishSummary, 'name' | 'slug' | 'description' | 'image' | 'seasons'>;

export type DishTranslator = ReturnType<typeof useTranslations<'home.dish'>>;

export const PICKER_PAGE_SIZE = 4;

const SEASON_SLUGS = ['xuan', 'ha', 'thu', 'dong'] as const;

type SeasonSlug = (typeof SEASON_SLUGS)[number];

const isSeasonSlug = (slug: string): slug is SeasonSlug => (SEASON_SLUGS as readonly string[]).includes(slug);

const SEASON_BY_MONTH: Record<number, SeasonSlug> = {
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

export function currentSeasonSlug(date: Date): SeasonSlug {
    const month = Number(
        new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).format(date),
    );
    return SEASON_BY_MONTH[month] ?? 'dong';
}

export function pickInitialIndex(dishes: HomeDish[], date: Date): number {
    const season = currentSeasonSlug(date);
    const index = dishes.findIndex((dish) => dish.seasons.some((item) => item.season.slug === season));
    return index === -1 ? 0 : index;
}

export function seasonLabel(season: { name: string; slug: string }, t: DishTranslator): string {
    if (isSeasonSlug(season.slug)) {
        return t(`seasons.${season.slug}`);
    }
    return t('season', { name: season.name, lowerName: season.name.toLocaleLowerCase('vi-VN') });
}

export function dishEyebrow(dish: HomeDish, t: DishTranslator): string {
    const first = dish.seasons[0];
    return first ? t('seasonal', { season: seasonLabel(first.season, t) }) : t('plain');
}

export function toHomeDish(dish: DishSummary): HomeDish {
    return {
        name: dish.name,
        slug: dish.slug,
        description: dish.description,
        image: dish.image,
        seasons: dish.seasons,
    };
}

export function dishHref(slug: string): string {
    return `/mon-an/${encodeURIComponent(slug)}`;
}

export function restaurantsForDishHref(slug: string): string {
    return `/quan-an?dish=${encodeURIComponent(slug)}`;
}

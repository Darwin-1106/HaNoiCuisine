// Message catalogue: one JSON file per namespace and locale, merged by a loader per locale (Vietnamese is the reference)
import type { AppLocale } from '../routing';
import type articles from './vi/articles.json';
import type auth from './vi/auth.json';
import type common from './vi/common.json';
import type dishes from './vi/dishes.json';
import type home from './vi/home.json';
import type itineraries from './vi/itineraries.json';
import type layout from './vi/layout.json';
import type recipes from './vi/recipes.json';
import type restaurantDetail from './vi/restaurantDetail.json';
import type restaurants from './vi/restaurants.json';
import type reviews from './vi/reviews.json';
import type favorites from './vi/favorites.json';
import type seasons from './vi/seasons.json';
import type search from './vi/search.json';
import type seo from './vi/seo.json';

export type Messages = {
    common: typeof common;
    layout: typeof layout;
    seo: typeof seo;
    search: typeof search;
    auth: typeof auth;
    restaurants: typeof restaurants;
    restaurantDetail: typeof restaurantDetail;
    reviews: typeof reviews;
    favorites: typeof favorites;
    dishes: typeof dishes;
    seasons: typeof seasons;
    articles: typeof articles;
    itineraries: typeof itineraries;
    home: typeof home;
    recipes: typeof recipes;
};

export type Namespace = keyof Messages;

export const messageLoaders: Record<AppLocale, () => Promise<Messages>> = {
    vi: async () => ({
        common: (await import('./vi/common.json')).default,
        layout: (await import('./vi/layout.json')).default,
        seo: (await import('./vi/seo.json')).default,
        search: (await import('./vi/search.json')).default,
        auth: (await import('./vi/auth.json')).default,
        restaurants: (await import('./vi/restaurants.json')).default,
        restaurantDetail: (await import('./vi/restaurantDetail.json')).default,
        reviews: (await import('./vi/reviews.json')).default,
        favorites: (await import('./vi/favorites.json')).default,
        dishes: (await import('./vi/dishes.json')).default,
        seasons: (await import('./vi/seasons.json')).default,
        articles: (await import('./vi/articles.json')).default,
        itineraries: (await import('./vi/itineraries.json')).default,
        home: (await import('./vi/home.json')).default,
        recipes: (await import('./vi/recipes.json')).default,
    }),
    en: async () => ({
        common: (await import('./en/common.json')).default,
        layout: (await import('./en/layout.json')).default,
        seo: (await import('./en/seo.json')).default,
        search: (await import('./en/search.json')).default,
        auth: (await import('./en/auth.json')).default,
        restaurants: (await import('./en/restaurants.json')).default,
        restaurantDetail: (await import('./en/restaurantDetail.json')).default,
        reviews: (await import('./en/reviews.json')).default,
        favorites: (await import('./en/favorites.json')).default,
        dishes: (await import('./en/dishes.json')).default,
        seasons: (await import('./en/seasons.json')).default,
        articles: (await import('./en/articles.json')).default,
        itineraries: (await import('./en/itineraries.json')).default,
        home: (await import('./en/home.json')).default,
        recipes: (await import('./en/recipes.json')).default,
    }),
};

export function loadMessages(locale: AppLocale): Promise<Messages> {
    return messageLoaders[locale]();
}

// Schema.org builders for restaurant, recipe and article detail pages, using only real API data
import type { ArticleDetail, RecipeDetail, RestaurantDetail } from '@/lib/api/types';
import { averageRating, formatPriceRange, toCoordinates } from '@/lib/format';
import type { JsonLdData } from './json-ld';

const CONTEXT = 'https://schema.org';

export function httpsImage(src: string | null | undefined): string | undefined {
    if (!src) {
        return undefined;
    }
    try {
        return new URL(src).protocol === 'https:' ? src : undefined;
    } catch {
        return undefined;
    }
}

export function isoDuration(minutes: number | null): string | undefined {
    if (minutes === null || !Number.isInteger(minutes) || minutes <= 0) {
        return undefined;
    }
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return `PT${hours > 0 ? `${hours}H` : ''}${rest > 0 ? `${rest}M` : ''}`;
}

function defined(data: Record<string, unknown>): JsonLdData {
    return Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
}

export function restaurantJsonLd(restaurant: RestaurantDetail, url: string): JsonLdData {
    const coordinates = toCoordinates(restaurant.lat, restaurant.lng);
    const average = averageRating(restaurant.reviews.map((review) => review.rating));
    return defined({
        '@context': CONTEXT,
        '@type': 'Restaurant',
        name: restaurant.name,
        url,
        description: restaurant.description ?? undefined,
        image: httpsImage(restaurant.coverImage),
        telephone: restaurant.phone ?? undefined,
        address: {
            '@type': 'PostalAddress',
            streetAddress: restaurant.address,
            addressLocality: 'Hà Nội',
            addressCountry: 'VN',
        },
        geo: coordinates
            ? { '@type': 'GeoCoordinates', latitude: coordinates[0], longitude: coordinates[1] }
            : undefined,
        priceRange: formatPriceRange(restaurant.priceMin, restaurant.priceMax) ?? undefined,
        aggregateRating:
            average !== null
                ? {
                      '@type': 'AggregateRating',
                      ratingValue: average,
                      reviewCount: restaurant.reviews.length,
                      bestRating: 5,
                      worstRating: 1,
                  }
                : undefined,
    });
}

function ingredientText(item: RecipeDetail['ingredients'][number]): string {
    return [item.quantity, item.unit, item.name].filter(Boolean).join(' ');
}

export function recipeJsonLd(recipe: RecipeDetail, url: string): JsonLdData {
    return defined({
        '@context': CONTEXT,
        '@type': 'Recipe',
        name: recipe.title,
        url,
        image: httpsImage(recipe.image),
        recipeCategory: recipe.dish.name,
        recipeCuisine: 'Ẩm thực Hà Nội',
        recipeYield: `${recipe.servings} người`,
        totalTime: isoDuration(recipe.cookMinutes),
        recipeIngredient: recipe.ingredients.map(ingredientText),
        recipeInstructions: recipe.steps.map((text, index) => ({
            '@type': 'HowToStep',
            position: index + 1,
            text,
        })),
    });
}

export function articleJsonLd(article: ArticleDetail, url: string): JsonLdData {
    return defined({
        '@context': CONTEXT,
        '@type': 'Article',
        headline: article.title,
        description: article.summary ?? undefined,
        datePublished: article.publishedAt,
        author: article.author ? { '@type': 'Person', name: article.author.name } : undefined,
        image: httpsImage(article.coverImage),
        inLanguage: 'vi-VN',
        url,
        mainEntityOfPage: url,
    });
}

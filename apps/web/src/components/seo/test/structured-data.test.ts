// Structured data tests: Restaurant, Recipe and Article JSON-LD from real API fields, labels in the page locale
import { describe, expect, it } from 'vitest';
import type { RestaurantDetail } from '@/lib/api/types';
import { autumnArticle, phoRecipe, phoThinDetail } from '@/test/fixtures';
import { articleJsonLd, httpsImage, isoDuration, recipeJsonLd, restaurantJsonLd } from '../structured-data';

const URL_BASE = 'https://hanoicuisine.test';

const review = (id: number, rating: number) => ({
    id,
    rating,
    comment: null,
    createdAt: '2026-11-01T00:00:00.000Z',
    user: { name: 'Lan' },
});

describe('httpsImage', () => {
    it('keeps only https URLs', () => {
        expect(httpsImage('https://cdn.example.test/pho.jpg')).toBe('https://cdn.example.test/pho.jpg');
        expect(httpsImage('http://cdn.example.test/pho.jpg')).toBeUndefined();
        expect(httpsImage('javascript:alert(1)')).toBeUndefined();
        expect(httpsImage('/images/pho.jpg')).toBeUndefined();
        expect(httpsImage(null)).toBeUndefined();
    });
});

describe('isoDuration', () => {
    it('formats minutes as an ISO 8601 duration', () => {
        expect(isoDuration(45)).toBe('PT45M');
        expect(isoDuration(60)).toBe('PT1H');
        expect(isoDuration(240)).toBe('PT4H');
        expect(isoDuration(95)).toBe('PT1H35M');
    });

    it('leaves out missing or invalid times', () => {
        expect(isoDuration(null)).toBeUndefined();
        expect(isoDuration(0)).toBeUndefined();
        expect(isoDuration(-5)).toBeUndefined();
        expect(isoDuration(12.5)).toBeUndefined();
    });
});

describe('restaurantJsonLd', () => {
    const url = `${URL_BASE}/quan-an/pho-thin-lo-duc`;

    it('describes the restaurant with address in Hà Nội, geo, price range and rating', () => {
        const restaurant: RestaurantDetail = {
            ...phoThinDetail,
            phone: '024 3821 2709',
            reviews: [review(1, 5), review(2, 4), review(3, 4)],
        };

        expect(restaurantJsonLd(restaurant, url, 'vi')).toEqual({
            '@context': 'https://schema.org',
            '@type': 'Restaurant',
            name: 'Phở Thìn Lò Đúc',
            url,
            description: 'Quán nổi tiếng với món Phở bò.',
            telephone: '024 3821 2709',
            address: {
                '@type': 'PostalAddress',
                streetAddress: '13 Lò Đúc',
                addressLocality: 'Hà Nội',
                addressCountry: 'VN',
            },
            geo: { '@type': 'GeoCoordinates', latitude: 21.017, longitude: 105.856 },
            priceRange: '50.000đ – 80.000đ',
            aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: 4.3,
                reviewCount: 3,
                bestRating: 5,
                worstRating: 1,
            },
        });
    });

    it('leaves out rating, geo, price, phone and image when the data is missing', () => {
        const data = restaurantJsonLd(
            {
                ...phoThinDetail,
                reviews: [],
                lat: null,
                lng: '105.8',
                priceMin: null,
                priceMax: null,
                description: null,
                coverImage: 'http://insecure.example.test/a.jpg',
            },
            url,
            'vi',
        );

        for (const key of ['aggregateRating', 'geo', 'priceRange', 'telephone', 'image', 'description']) {
            expect(data).not.toHaveProperty(key);
        }
    });

    it('formats the price range for English pages', () => {
        expect(restaurantJsonLd(phoThinDetail, `${URL_BASE}/en/quan-an/pho-thin-lo-duc`, 'en').priceRange).toBe(
            '50,000 VND – 80,000 VND',
        );
    });

    it('adds an https cover image', () => {
        const data = restaurantJsonLd({ ...phoThinDetail, coverImage: 'https://cdn.example.test/pho.jpg' }, url, 'vi');
        expect(data.image).toBe('https://cdn.example.test/pho.jpg');
    });
});

describe('recipeJsonLd', () => {
    const url = `${URL_BASE}/cong-thuc/cach-nau-pho-bo`;

    it('lists ingredients as strings, steps as HowToStep, yield and total time', () => {
        const recipe = {
            ...phoRecipe,
            ingredients: [...phoRecipe.ingredients, { name: 'Hành lá', quantity: null, unit: null }],
        };

        expect(recipeJsonLd(recipe, url, 'vi')).toEqual({
            '@context': 'https://schema.org',
            '@type': 'Recipe',
            name: 'Cách nấu phở bò Hà Nội',
            url,
            recipeCategory: 'Phở bò',
            recipeCuisine: 'Ẩm thực Hà Nội',
            recipeYield: '4 người',
            totalTime: 'PT4H',
            recipeIngredient: ['1 kg Xương bò', '1 củ Gừng', 'Hành lá'],
            recipeInstructions: [
                { '@type': 'HowToStep', position: 1, text: 'Chần xương bò.' },
                { '@type': 'HowToStep', position: 2, text: 'Ninh xương 4 tiếng.' },
            ],
            inLanguage: 'vi-VN',
        });
    });

    it('labels cuisine and yield in English on English pages but declares the Vietnamese content language', () => {
        const data = recipeJsonLd(phoRecipe, `${URL_BASE}/en/cong-thuc/cach-nau-pho-bo`, 'en');

        expect(data.inLanguage).toBe('vi-VN');

        expect(data.recipeCuisine).toBe('Hanoi cuisine');
        expect(data.recipeYield).toBe('4 servings');
        expect(recipeJsonLd({ ...phoRecipe, servings: 1 }, url, 'en').recipeYield).toBe('1 serving');
    });

    it('leaves out total time and image when unknown or not https', () => {
        const data = recipeJsonLd({ ...phoRecipe, cookMinutes: null, image: 'ftp://x.test/a.jpg' }, url, 'vi');
        expect(data).not.toHaveProperty('totalTime');
        expect(data).not.toHaveProperty('image');
    });
});

describe('articleJsonLd', () => {
    const url = `${URL_BASE}/cam-nang/mua-thu-ha-noi-an-gi`;

    it('uses headline, publish date, author and summary', () => {
        expect(articleJsonLd(autumnArticle, url)).toEqual({
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: 'Mùa thu Hà Nội ăn gì?',
            description: 'Cốm, hồng và những món chỉ có khi gió heo may về.',
            datePublished: '2026-10-20T00:00:00.000Z',
            author: { '@type': 'Person', name: 'Admin' },
            inLanguage: 'vi-VN',
            url,
            mainEntityOfPage: url,
        });
    });

    it('leaves out author and description when absent and adds an https cover', () => {
        const data = articleJsonLd(
            { ...autumnArticle, author: null, summary: null, coverImage: 'https://cdn.example.test/thu.jpg' },
            url,
        );
        expect(data).not.toHaveProperty('author');
        expect(data).not.toHaveProperty('description');
        expect(data.image).toBe('https://cdn.example.test/thu.jpg');
    });
});

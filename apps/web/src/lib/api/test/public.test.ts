// Public reader tests: endpoint paths, encoded slugs, filters passed as the query and unwrapped lookup lists
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as publicApi from '../public';
import { apiGet, apiGetOrNull } from '../server';

vi.mock('../server', () => ({
    apiGet: vi.fn(),
    apiGetOrNull: vi.fn(),
}));

const get = vi.mocked(apiGet);
const getOrNull = vi.mocked(apiGetOrNull);

const DETAIL_READERS = [
    ['getRestaurant', '/restaurants/'],
    ['getDish', '/dishes/'],
    ['getSeason', '/seasons/'],
    ['getRecipe', '/recipes/'],
    ['getArticle', '/articles/'],
    ['getItinerary', '/itineraries/'],
] as const;

beforeEach(() => {
    get.mockResolvedValue({ items: [] });
    getOrNull.mockResolvedValue(null);
});

describe('list readers', () => {
    it.each([
        ['listRestaurants', '/restaurants'],
        ['listDishes', '/dishes'],
        ['listRecipes', '/recipes'],
        ['listArticles', '/articles'],
        ['listItineraries', '/itineraries'],
    ] as const)('%s calls %s with an empty query by default', async (name, path) => {
        await publicApi[name]();

        expect(get).toHaveBeenCalledWith(path, {});
    });

    it('passes restaurant filters through as the query', async () => {
        const filters = { district: 'hoan-kiem', dish: 'pho-bo', q: 'phở', maxPrice: 50000, page: 2, limit: 12 };

        await publicApi.listRestaurants(filters);

        expect(get).toHaveBeenCalledWith('/restaurants', filters);
    });

    it('passes dish, recipe, article and itinerary filters through', async () => {
        await publicApi.listDishes({ season: 'dong', tag: 'nuoc', q: 'bún', page: 3 });
        await publicApi.listRecipes({ dish: 'pho-bo', difficulty: 'easy' });
        await publicApi.listArticles({ q: 'phở', page: 2 });
        await publicApi.listItineraries({ page: 4, limit: 6 });

        expect(get).toHaveBeenNthCalledWith(1, '/dishes', { season: 'dong', tag: 'nuoc', q: 'bún', page: 3 });
        expect(get).toHaveBeenNthCalledWith(2, '/recipes', { dish: 'pho-bo', difficulty: 'easy' });
        expect(get).toHaveBeenNthCalledWith(3, '/articles', { q: 'phở', page: 2 });
        expect(get).toHaveBeenNthCalledWith(4, '/itineraries', { page: 4, limit: 6 });
    });

    it('listSeasons calls /seasons and returns the array', async () => {
        get.mockResolvedValue([{ name: 'Đông', slug: 'dong', dishCount: 3 }]);

        await expect(publicApi.listSeasons()).resolves.toEqual([{ name: 'Đông', slug: 'dong', dishCount: 3 }]);
        expect(get).toHaveBeenCalledWith('/seasons');
    });

    it.each([
        ['listDistricts', '/districts'],
        ['listTags', '/tags'],
    ] as const)('%s unwraps the items of %s', async (name, path) => {
        get.mockResolvedValue({ items: [{ id: 1, name: 'A', slug: 'a' }] });

        await expect(publicApi[name]()).resolves.toEqual([{ id: 1, name: 'A', slug: 'a' }]);
        expect(get).toHaveBeenCalledWith(path);
    });

    it('search passes q as the query', async () => {
        await publicApi.search('bún chả');

        expect(get).toHaveBeenCalledWith('/search', { q: 'bún chả' });
    });

    it('propagates API errors from list readers', async () => {
        get.mockRejectedValue(new Error('down'));

        await expect(publicApi.listDishes()).rejects.toThrow('down');
    });
});

describe('detail readers', () => {
    it.each(DETAIL_READERS)('%s reads %s<slug> through apiGetOrNull', async (name, prefix) => {
        getOrNull.mockResolvedValue({ slug: 'pho-bo' });

        await expect(publicApi[name]('pho-bo')).resolves.toEqual({ slug: 'pho-bo' });
        expect(getOrNull).toHaveBeenCalledWith(`${prefix}pho-bo`);
        expect(get).not.toHaveBeenCalled();
    });

    it.each(DETAIL_READERS)('%s encodes the slug so it cannot change the path', async (name, prefix) => {
        await publicApi[name]('../admin?x=1#y');

        expect(getOrNull).toHaveBeenCalledWith(`${prefix}..%2Fadmin%3Fx%3D1%23y`);
    });

    it('returns null when the reader finds nothing', async () => {
        await expect(publicApi.getDish('khong-co')).resolves.toBeNull();
    });
});

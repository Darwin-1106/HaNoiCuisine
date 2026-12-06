// Search service tests: published-only filters, selected fields, ordering and limits with Prisma mocked
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../../../database/prisma.js';
import { search } from '../services/search.service.js';

vi.mock('../../../database/prisma.js', () => ({
    prisma: {
        restaurant: { findMany: vi.fn() },
        dish: { findMany: vi.fn() },
        recipe: { findMany: vi.fn() },
        article: { findMany: vi.fn() },
    },
}));

const db = {
    restaurant: vi.mocked(prisma.restaurant.findMany),
    dish: vi.mocked(prisma.dish.findMany),
    recipe: vi.mocked(prisma.recipe.findMany),
    article: vi.mocked(prisma.article.findMany),
};
const now = new Date('2026-12-06T12:00:00Z');

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    for (const findMany of Object.values(db)) findMany.mockResolvedValue([]);
});

afterEach(() => {
    vi.useRealTimers();
});

describe('search', () => {
    it('searches only published restaurants by name', async () => {
        await search('phở');

        expect(db.restaurant).toHaveBeenCalledWith({
            where: { published: true, name: { contains: 'phở' } },
            select: { name: true, slug: true },
            orderBy: [{ name: 'asc' }, { id: 'asc' }],
            take: 5,
        });
    });

    it('searches dishes by name', async () => {
        await search('phở');

        expect(db.dish).toHaveBeenCalledWith({
            where: { name: { contains: 'phở' } },
            select: { name: true, slug: true },
            orderBy: [{ name: 'asc' }, { id: 'asc' }],
            take: 5,
        });
    });

    it('searches recipes by title', async () => {
        await search('phở');

        expect(db.recipe).toHaveBeenCalledWith({
            where: { title: { contains: 'phở' } },
            select: { title: true, slug: true },
            orderBy: [{ title: 'asc' }, { id: 'asc' }],
            take: 5,
        });
    });

    it('searches only articles already published by title or summary, newest first', async () => {
        await search('phở');

        expect(db.article).toHaveBeenCalledWith({
            where: {
                publishedAt: { lte: now },
                OR: [{ title: { contains: 'phở' } }, { summary: { contains: 'phở' } }],
            },
            select: { title: true, slug: true },
            orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
            take: 5,
        });
    });

    it('returns the rows grouped by type', async () => {
        db.restaurant.mockResolvedValue([{ name: 'Phở Bát Đàn', slug: 'pho-bat-dan' }] as never);
        db.dish.mockResolvedValue([{ name: 'Phở bò', slug: 'pho-bo' }] as never);
        db.recipe.mockResolvedValue([{ title: 'Phở bò tái', slug: 'pho-bo-tai' }] as never);
        db.article.mockResolvedValue([{ title: 'Lịch sử phở', slug: 'lich-su-pho' }] as never);

        await expect(search('phở')).resolves.toEqual({
            restaurants: [{ name: 'Phở Bát Đàn', slug: 'pho-bat-dan' }],
            dishes: [{ name: 'Phở bò', slug: 'pho-bo' }],
            recipes: [{ title: 'Phở bò tái', slug: 'pho-bo-tai' }],
            articles: [{ title: 'Lịch sử phở', slug: 'lich-su-pho' }],
        });
    });

    it('propagates database errors', async () => {
        db.dish.mockRejectedValue(new Error('database is down'));

        await expect(search('phở')).rejects.toThrow('database is down');
    });
});

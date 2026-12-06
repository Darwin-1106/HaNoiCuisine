// Search service: find published restaurants, dishes, recipes and published articles by text (Prisma)
import type { Prisma } from '@prisma/client';
import { prisma } from '../../../database/prisma.js';

export const searchLimit = 5;

const restaurantSelect = { name: true, slug: true } satisfies Prisma.RestaurantSelect;
const dishSelect = { name: true, slug: true } satisfies Prisma.DishSelect;
const recipeSelect = { title: true, slug: true } satisfies Prisma.RecipeSelect;
const articleSelect = { title: true, slug: true } satisfies Prisma.ArticleSelect;

export async function search(q: string) {
    const [restaurants, dishes, recipes, articles] = await Promise.all([
        prisma.restaurant.findMany({
            where: { published: true, name: { contains: q } },
            select: restaurantSelect,
            orderBy: [{ name: 'asc' }, { id: 'asc' }],
            take: searchLimit,
        }),
        prisma.dish.findMany({
            where: { name: { contains: q } },
            select: dishSelect,
            orderBy: [{ name: 'asc' }, { id: 'asc' }],
            take: searchLimit,
        }),
        prisma.recipe.findMany({
            where: { title: { contains: q } },
            select: recipeSelect,
            orderBy: [{ title: 'asc' }, { id: 'asc' }],
            take: searchLimit,
        }),
        prisma.article.findMany({
            where: {
                publishedAt: { lte: new Date() },
                OR: [{ title: { contains: q } }, { summary: { contains: q } }],
            },
            select: articleSelect,
            orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
            take: searchLimit,
        }),
    ]);

    return { restaurants, dishes, recipes, articles };
}

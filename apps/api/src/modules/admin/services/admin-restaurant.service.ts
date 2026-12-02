// List restaurants for admins and change visibility without deleting data
import { Prisma } from '@prisma/client';
import { prisma } from '../../../database/prisma.js';
import type {
    CreateAdminRestaurantBody,
    ListAdminRestaurantsQuery,
    SaveAdminRestaurantDishBody,
    UpdateAdminRestaurantBody,
} from '../schemas/admin-restaurant.schema.js';

const restaurantTagSelect = {
    restaurantId: true,
    tagId: true,
} satisfies Prisma.RestaurantTagSelect;

export async function listAdminRestaurants({ page, limit }: ListAdminRestaurantsQuery) {
    const [items, total] = await Promise.all([
        prisma.restaurant.findMany({
            select: { id: true, name: true, slug: true, address: true, districtId: true, published: true },
            orderBy: { id: 'asc' },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma.restaurant.count(),
    ]);

    return { items, total, page, limit };
}

export async function setRestaurantVisibility(id: number, published: boolean) {
    try {
        return await prisma.restaurant.update({
            where: { id },
            data: { published },
            select: { id: true, published: true },
        });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            return null;
        }

        throw error;
    }
}

const restaurantWriteSelect = {
    id: true,
    name: true,
    slug: true,
    address: true,
    districtId: true,
    openHours: true,
    phone: true,
    description: true,
    priceMin: true,
    priceMax: true,
    published: true,
} satisfies Prisma.RestaurantSelect;

function handleRestaurantWriteError(error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') return { status: 'duplicate_slug' as const };
        if (error.code === 'P2003') return { status: 'invalid_district' as const };
        if (error.code === 'P2025') return { status: 'not_found' as const };
    }

    throw error;
}

export async function createAdminRestaurant(body: CreateAdminRestaurantBody) {
    try {
        const restaurant = await prisma.restaurant.create({
            data: { ...body, published: false },
            select: restaurantWriteSelect,
        });

        return { status: 'ok' as const, restaurant };
    } catch (error) {
        return handleRestaurantWriteError(error);
    }
}

export async function updateAdminRestaurant(id: number, body: UpdateAdminRestaurantBody) {
    try {
        const restaurant = await prisma.restaurant.update({
            where: { id },
            data: body,
            select: restaurantWriteSelect,
        });

        return { status: 'ok' as const, restaurant };
    } catch (error) {
        return handleRestaurantWriteError(error);
    }
}

export function getAdminRestaurantById(id: number) {
    return prisma.restaurant.findUnique({
        where: { id },
        select: {
            ...restaurantWriteSelect,
            dishes: {
                orderBy: { dishId: 'asc' },
                select: {
                    signature: true,
                    dish: { select: { id: true, name: true, slug: true } },
                },
            },
        },
    });
}

export async function saveAdminRestaurantDish(
    restaurantId: number,
    dishId: number,
    { signature }: SaveAdminRestaurantDishBody,
) {
    const key = { restaurantId, dishId };
    const save = () =>
        prisma.restaurantDish.upsert({
            where: { restaurantId_dishId: key },
            create: { ...key, signature },
            update: { signature },
        });

    try {
        return await save().catch((error: unknown) => {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
                return save();
            }
            throw error;
        });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
            return null;
        }
        throw error;
    }
}

export async function removeAdminRestaurantDish(restaurantId: number, dishId: number) {
    await prisma.restaurantDish.deleteMany({
        where: { restaurantId, dishId },
    });
}

export async function saveAdminRestaurantTag(restaurantId: number, tagId: number) {
    const key = { restaurantId, tagId };
    const save = () =>
        prisma.restaurantTag.upsert({
            where: { restaurantId_tagId: key },
            create: key,
            update: {},
            select: restaurantTagSelect,
        });

    try {
        return await save().catch((error: unknown) => {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
                return save();
            }
            throw error;
        });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
            return null;
        }
        throw error;
    }
}

export async function removeAdminRestaurantTag(restaurantId: number, tagId: number) {
    await prisma.restaurantTag.deleteMany({ where: { restaurantId, tagId } });
}

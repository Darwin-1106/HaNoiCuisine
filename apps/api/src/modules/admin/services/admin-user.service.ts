// Read paginated users for admins without emails or password hashes
import type { Prisma } from '@prisma/client';
import { prisma } from '../../../database/prisma.js';
import type { ListAdminUsersQuery } from '../schemas/admin-user.schema.js';

const userListSelect = {
    id: true,
    name: true,
    role: true,
    createdAt: true,
    _count: { select: { reviews: true, favorites: true } },
} satisfies Prisma.UserSelect;

export async function listAdminUsers({ page, limit, q }: ListAdminUsersQuery) {
    const where: Prisma.UserWhereInput = q ? { name: { contains: q } } : {};

    const [users, total] = await Promise.all([
        prisma.user.findMany({
            where,
            select: userListSelect,
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma.user.count({ where }),
    ]);

    const items = users.map(({ _count, ...user }) => ({
        ...user,
        reviewCount: _count.reviews,
        favoriteCount: _count.favorites,
    }));

    return { items, total, page, limit };
}

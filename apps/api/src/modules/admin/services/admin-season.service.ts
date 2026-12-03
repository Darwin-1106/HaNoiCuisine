// Read and write seasons for admins with dish counts
import type { Prisma } from '@prisma/client';
import { prisma } from '../../../database/prisma.js';
import type { CreateAdminSeasonBody, UpdateAdminSeasonBody } from '../schemas/admin-season.schema.js';

const seasonListSelect = {
    id: true,
    name: true,
    slug: true,
    _count: { select: { dishes: true } },
} satisfies Prisma.SeasonSelect;

const seasonWriteSelect = {
    id: true,
    name: true,
    slug: true,
} satisfies Prisma.SeasonSelect;

export async function listAdminSeasons() {
    const seasons = await prisma.season.findMany({ select: seasonListSelect, orderBy: { id: 'asc' } });
    const items = seasons.map(({ _count, ...season }) => ({ ...season, dishCount: _count.dishes }));
    return { items };
}

export function createAdminSeason(body: CreateAdminSeasonBody) {
    return prisma.season.create({ data: body, select: seasonWriteSelect });
}

export function updateAdminSeason(id: number, body: UpdateAdminSeasonBody) {
    return prisma.season.update({ where: { id }, data: body, select: seasonWriteSelect });
}

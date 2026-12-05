// Lookup service: public district and tag lists for web filters (Prisma)
import type { Prisma } from '@prisma/client';
import { prisma } from '../../../database/prisma.js';

const lookupSelect = { id: true, name: true, slug: true } satisfies Prisma.DistrictSelect & Prisma.TagSelect;

const lookupOrder = [{ name: 'asc' }, { id: 'asc' }] satisfies Prisma.DistrictOrderByWithRelationInput[] &
    Prisma.TagOrderByWithRelationInput[];

export function listDistricts() {
    return prisma.district.findMany({ select: lookupSelect, orderBy: lookupOrder });
}

export function listTags() {
    return prisma.tag.findMany({ select: lookupSelect, orderBy: lookupOrder });
}

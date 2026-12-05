// Lookup service tests: selected fields and ordering of districts and tags with Prisma mocked
import { describe, expect, it, vi } from 'vitest';
import { prisma } from '../../../database/prisma.js';
import { listDistricts, listTags } from '../services/lookup.service.js';

vi.mock('../../../database/prisma.js', () => ({
    prisma: {
        district: { findMany: vi.fn() },
        tag: { findMany: vi.fn() },
    },
}));

const cases = [
    { name: 'listDistricts', run: listDistricts, findMany: vi.mocked(prisma.district.findMany) },
    { name: 'listTags', run: listTags, findMany: vi.mocked(prisma.tag.findMany) },
];

describe.each(cases)('$name', ({ run, findMany }) => {
    it('selects only id, name and slug', async () => {
        findMany.mockResolvedValue([]);

        await run();

        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({ select: { id: true, name: true, slug: true } }),
        );
    });

    it('orders by name then id so equal names stay stable', async () => {
        findMany.mockResolvedValue([]);

        await run();

        expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ orderBy: [{ name: 'asc' }, { id: 'asc' }] }));
    });

    it('returns the rows from the database', async () => {
        const rows = [{ id: 1, name: 'Hoàn Kiếm', slug: 'hoan-kiem' }];
        findMany.mockResolvedValue(rows as never);

        await expect(run()).resolves.toEqual(rows);
    });
});

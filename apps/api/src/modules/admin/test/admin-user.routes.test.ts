// Verify the admin user list through the router with Prisma mocked
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../../app.js';
import { prisma } from '../../../database/prisma.js';
import { getUserBySessionToken } from '../../auth/services/auth.service.js';

vi.mock('../../../database/prisma.js', () => ({
    prisma: {
        user: { findMany: vi.fn(), count: vi.fn() },
    },
}));
vi.mock('../../auth/services/auth.service.js', () => ({ getUserBySessionToken: vi.fn() }));

const app = createApp();
const db = vi.mocked(prisma.user);
const lookup = vi.mocked(getUserBySessionToken);
const admin = { id: 7, email: 'an@example.com', name: 'An', role: 'ADMIN' as const };
const cookie = 'token=admin-session';
const path = '/api/v1/admin/users';
const listSelect = {
    id: true,
    name: true,
    role: true,
    createdAt: true,
    _count: { select: { reviews: true, favorites: true } },
};
const orderBy = [{ createdAt: 'desc' }, { id: 'desc' }];

function expectNoQuery() {
    expect(db.findMany).not.toHaveBeenCalled();
    expect(db.count).not.toHaveBeenCalled();
}

beforeEach(() => {
    lookup.mockResolvedValue(admin);
});

describe('GET /api/v1/admin/users', () => {
    it('lists users with counts newest first without caching or private fields', async () => {
        db.findMany.mockResolvedValue([
            {
                id: 9,
                name: 'Bình',
                role: 'USER',
                createdAt: new Date('2026-11-02T03:00:00.000Z'),
                _count: { reviews: 2, favorites: 5 },
            },
            {
                id: 7,
                name: 'An',
                role: 'ADMIN',
                createdAt: new Date('2026-10-01T08:30:00.000Z'),
                _count: { reviews: 0, favorites: 0 },
            },
        ] as never);
        db.count.mockResolvedValue(2);

        const res = await request(app).get(path).set('Cookie', cookie);

        expect(res.status).toBe(200);
        expect(res.headers['cache-control']).toBe('no-store');
        expect(res.body).toEqual({
            items: [
                {
                    id: 9,
                    name: 'Bình',
                    role: 'USER',
                    createdAt: '2026-11-02T03:00:00.000Z',
                    reviewCount: 2,
                    favoriteCount: 5,
                },
                {
                    id: 7,
                    name: 'An',
                    role: 'ADMIN',
                    createdAt: '2026-10-01T08:30:00.000Z',
                    reviewCount: 0,
                    favoriteCount: 0,
                },
            ],
            total: 2,
            page: 1,
            limit: 12,
        });
        expect(JSON.stringify(res.body)).not.toMatch(/email|passwordHash/);
        expect(db.findMany).toHaveBeenCalledExactlyOnceWith({
            where: {},
            select: listSelect,
            orderBy,
            skip: 0,
            take: 12,
        });
        expect(db.count).toHaveBeenCalledExactlyOnceWith({ where: {} });
    });

    it('filters by a trimmed name search on the requested page', async () => {
        db.findMany.mockResolvedValue([]);
        db.count.mockResolvedValue(7);

        const res = await request(app).get(path).query({ q: '  Bình ', page: 2, limit: 5 }).set('Cookie', cookie);

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ items: [], total: 7, page: 2, limit: 5 });
        expect(db.findMany).toHaveBeenCalledExactlyOnceWith({
            where: { name: { contains: 'Bình' } },
            select: listSelect,
            orderBy,
            skip: 5,
            take: 5,
        });
        expect(db.count).toHaveBeenCalledExactlyOnceWith({ where: { name: { contains: 'Bình' } } });
    });

    it.each([
        { page: 0 },
        { page: 10_001 },
        { limit: 0 },
        { limit: 51 },
        { page: 'abc' },
        { limit: '1.5' },
        { q: '  ' },
        { q: 'a'.repeat(101) },
    ])('rejects invalid query %o before querying', async (query) => {
        const res = await request(app).get(path).query(query).set('Cookie', cookie);

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Tham số không hợp lệ');
        expectNoQuery();
    });

    it('rejects unauthenticated requests before querying users', async () => {
        const res = await request(app).get(path);

        expect(res.status).toBe(401);
        expect(lookup).not.toHaveBeenCalled();
        expectNoQuery();
    });

    it('rejects regular users before querying users', async () => {
        lookup.mockResolvedValue({ ...admin, role: 'USER' });

        const res = await request(app).get(path).set('Cookie', cookie);

        expect(res.status).toBe(403);
        expectNoQuery();
    });

    it.each(['post', 'put', 'patch', 'delete'] as const)('does not expose %s on the user list', async (method) => {
        const res = await request(app)
            [method](path)
            .set({ Cookie: cookie, Origin: 'test-origin', 'X-CSRF-Protection': '1' });

        expect(res.status).toBe(404);
        expectNoQuery();
    });

    it('returns a generic server error when the query fails', async () => {
        db.findMany.mockRejectedValue(new Error('Private database error'));
        db.count.mockResolvedValue(0);
        vi.spyOn(console, 'error').mockImplementation(() => undefined);

        const res = await request(app).get(path).set('Cookie', cookie);

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ error: 'Lỗi máy chủ' });
    });
});

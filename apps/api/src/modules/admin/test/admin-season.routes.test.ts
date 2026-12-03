// Verify admin season list, creation, and updates through the router with Prisma mocked
import { Prisma } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../../app.js';
import { prisma } from '../../../database/prisma.js';
import { getUserBySessionToken } from '../../auth/services/auth.service.js';

vi.mock('../../../database/prisma.js', () => ({
    prisma: {
        season: { findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
    },
}));
vi.mock('../../auth/services/auth.service.js', () => ({ getUserBySessionToken: vi.fn() }));

const app = createApp();
const db = vi.mocked(prisma.season);
const lookup = vi.mocked(getUserBySessionToken);
const admin = { id: 7, email: 'an@example.com', name: 'An', role: 'ADMIN' as const };
const cookie = 'token=admin-session';
const headers = { Cookie: cookie, Origin: 'test-origin', 'X-CSRF-Protection': '1' };
const path = '/api/v1/admin/seasons';
const editPath = path + '/3';
const listSelect = { id: true, name: true, slug: true, _count: { select: { dishes: true } } };
const writeSelect = { id: true, name: true, slug: true };
const body = { name: 'Mùa thu', slug: 'mua-thu' };

function expectNoQuery() {
    expect(db.findMany).not.toHaveBeenCalled();
    expect(db.create).not.toHaveBeenCalled();
    expect(db.update).not.toHaveBeenCalled();
}

function knownError(code: string) {
    return new Prisma.PrismaClientKnownRequestError('Database constraint failed', { code, clientVersion: 'test' });
}

beforeEach(() => {
    lookup.mockResolvedValue(admin);
});

describe('GET /api/v1/admin/seasons', () => {
    it('lists seasons with dish counts ordered by id without caching', async () => {
        db.findMany.mockResolvedValue([
            { id: 1, name: 'Mùa xuân', slug: 'mua-xuan', _count: { dishes: 2 } },
            { id: 3, name: 'Mùa thu', slug: 'mua-thu', _count: { dishes: 0 } },
        ] as never);

        const res = await request(app).get(path).set('Cookie', cookie);

        expect(res.status).toBe(200);
        expect(res.headers['cache-control']).toBe('no-store');
        expect(res.body).toEqual({
            items: [
                { id: 1, name: 'Mùa xuân', slug: 'mua-xuan', dishCount: 2 },
                { id: 3, name: 'Mùa thu', slug: 'mua-thu', dishCount: 0 },
            ],
        });
        expect(db.findMany).toHaveBeenCalledExactlyOnceWith({ select: listSelect, orderBy: { id: 'asc' } });
    });

    it('rejects unauthenticated requests before querying seasons', async () => {
        const res = await request(app).get(path);

        expect(res.status).toBe(401);
        expect(lookup).not.toHaveBeenCalled();
        expectNoQuery();
    });

    it('rejects regular users before querying seasons', async () => {
        lookup.mockResolvedValue({ ...admin, role: 'USER' });

        const res = await request(app).get(path).set('Cookie', cookie);

        expect(res.status).toBe(403);
        expectNoQuery();
    });

    it('returns a generic server error when the query fails', async () => {
        db.findMany.mockRejectedValue(new Error('Private database error'));
        vi.spyOn(console, 'error').mockImplementation(() => undefined);

        const res = await request(app).get(path).set('Cookie', cookie);

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ error: 'Lỗi máy chủ' });
    });
});

describe('POST /api/v1/admin/seasons', () => {
    it('creates a season with trimmed fields without caching', async () => {
        const season = { id: 3, ...body };
        db.create.mockResolvedValue(season as never);

        const res = await request(app).post(path).set(headers).send({ name: '  Mùa thu ', slug: ' mua-thu ' });

        expect(res.status).toBe(201);
        expect(res.headers['cache-control']).toBe('no-store');
        expect(res.body).toEqual({ season });
        expect(db.create).toHaveBeenCalledExactlyOnceWith({ data: body, select: writeSelect });
    });

    it.each([
        {},
        { name: body.name },
        { slug: body.slug },
        { ...body, name: '   ' },
        { ...body, name: 'a'.repeat(51) },
        { ...body, slug: 'Mùa Thu' },
        { ...body, slug: 'mua--thu' },
        { ...body, slug: '' },
        { ...body, slug: 'a'.repeat(51) },
        { ...body, name: 42 },
        { ...body, id: 9 },
        { ...body, dishCount: 1 },
    ])('rejects invalid body %o before writing', async (input) => {
        const res = await request(app).post(path).set(headers).send(input);

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Dữ liệu không hợp lệ');
        expectNoQuery();
    });

    it('returns 409 when the slug is already used', async () => {
        db.create.mockRejectedValue(knownError('P2002'));

        const res = await request(app).post(path).set(headers).send(body);

        expect(res.status).toBe(409);
        expect(res.body).toEqual({ error: 'Slug đã được sử dụng' });
        expect(db.create).toHaveBeenCalledTimes(1);
    });
});

describe('PATCH /api/v1/admin/seasons/:id', () => {
    it('updates only the provided fields without caching', async () => {
        const season = { id: 3, name: 'Thu Hà Nội', slug: 'mua-thu' };
        db.update.mockResolvedValue(season as never);

        const res = await request(app).patch(editPath).set(headers).send({ name: '  Thu Hà Nội  ' });

        expect(res.status).toBe(200);
        expect(res.headers['cache-control']).toBe('no-store');
        expect(res.body).toEqual({ season });
        expect(db.update).toHaveBeenCalledExactlyOnceWith({
            where: { id: 3 },
            data: { name: 'Thu Hà Nội' },
            select: writeSelect,
        });
    });

    it('returns 404 when the season does not exist', async () => {
        db.update.mockRejectedValue(knownError('P2025'));

        const res = await request(app)
            .patch(path + '/2147483647')
            .set(headers)
            .send({ slug: 'thu-ha-noi' });

        expect(res.status).toBe(404);
        expect(res.body).toEqual({ error: 'Không tìm thấy mùa' });
        expect(db.update).toHaveBeenCalledExactlyOnceWith({
            where: { id: 2_147_483_647 },
            data: { slug: 'thu-ha-noi' },
            select: writeSelect,
        });
    });

    it('returns 409 when the new slug is already used', async () => {
        db.update.mockRejectedValue(knownError('P2002'));

        const res = await request(app).patch(editPath).set(headers).send({ slug: 'mua-he' });

        expect(res.status).toBe(409);
        expect(res.body).toEqual({ error: 'Slug đã được sử dụng' });
        expect(db.update).toHaveBeenCalledTimes(1);
    });

    it.each(['0', '-1', '01', '1.5', 'abc', '2147483648'])('rejects invalid id %s before writing', async (id) => {
        const res = await request(app)
            .patch(path + '/' + id)
            .set(headers)
            .send({ name: 'Thu Hà Nội' });

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Tham số không hợp lệ');
        expectNoQuery();
    });

    it.each([{}, { name: ' ' }, { slug: 'Mùa Thu' }, { name: null }, { dishCount: 1 }])(
        'rejects invalid body %o before writing',
        async (input) => {
            const res = await request(app).patch(editPath).set(headers).send(input);

            expect(res.status).toBe(400);
            expect(res.body.error).toBe('Dữ liệu không hợp lệ');
            expectNoQuery();
        },
    );
});

describe.each([
    ['post', path],
    ['patch', editPath],
] as const)('%s %s protection', (method, url) => {
    it('requires a session before writing', async () => {
        const res = await request(app)
            [method](url)
            .set({ Origin: headers.Origin, 'X-CSRF-Protection': '1' })
            .send(body);

        expect(res.status).toBe(401);
        expect(lookup).not.toHaveBeenCalled();
        expectNoQuery();
    });

    it('rejects regular users before writing', async () => {
        lookup.mockResolvedValue({ ...admin, role: 'USER' });

        const res = await request(app)[method](url).set(headers).send(body);

        expect(res.status).toBe(403);
        expectNoQuery();
    });

    it('requires CSRF headers before looking up the session or writing', async () => {
        const res = await request(app)[method](url).set('Cookie', cookie).send(body);

        expect(res.status).toBe(403);
        expect(lookup).not.toHaveBeenCalled();
        expectNoQuery();
    });

    it('returns a generic server error for an unexpected database error', async () => {
        db.create.mockRejectedValue(new Error('Private database error'));
        db.update.mockRejectedValue(new Error('Private database error'));
        vi.spyOn(console, 'error').mockImplementation(() => undefined);

        const res = await request(app)[method](url).set(headers).send(body);

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ error: 'Lỗi máy chủ' });
    });
});

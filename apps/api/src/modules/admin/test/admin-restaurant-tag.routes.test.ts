// Verify admin restaurant tag links through the router with Prisma mocked
import { Prisma } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../../app.js';
import { prisma } from '../../../database/prisma.js';
import { getUserBySessionToken } from '../../auth/services/auth.service.js';

vi.mock('../../../database/prisma.js', () => ({
    prisma: {
        restaurantTag: { upsert: vi.fn(), deleteMany: vi.fn() },
    },
}));
vi.mock('../../auth/services/auth.service.js', () => ({ getUserBySessionToken: vi.fn() }));

const app = createApp();
const db = vi.mocked(prisma.restaurantTag);
const lookup = vi.mocked(getUserBySessionToken);
const admin = { id: 7, email: 'an@example.com', name: 'An', role: 'ADMIN' as const };
const cookie = 'token=admin-session';
const headers = { Cookie: cookie, Origin: 'test-origin', 'X-CSRF-Protection': '1' };
const path = '/api/v1/admin/restaurants';
const tagPath = path + '/5/tags/3';
const key = { restaurantId: 5, tagId: 3 };
const upsertArgs = {
    where: { restaurantId_tagId: key },
    create: key,
    update: {},
    select: { restaurantId: true, tagId: true },
};

function expectNoWrite() {
    expect(db.upsert).not.toHaveBeenCalled();
    expect(db.deleteMany).not.toHaveBeenCalled();
}

function knownError(code: string) {
    return new Prisma.PrismaClientKnownRequestError('Database constraint failed', { code, clientVersion: 'test' });
}

beforeEach(() => {
    lookup.mockResolvedValue(admin);
});

describe('PUT /api/v1/admin/restaurants/:id/tags/:tagId', () => {
    it('links the tag without a body and without caching', async () => {
        db.upsert.mockResolvedValue(key as never);

        const res = await request(app).put(tagPath).set(headers);

        expect(res.status).toBe(200);
        expect(res.headers['cache-control']).toBe('no-store');
        expect(res.body).toEqual({ restaurantTag: key });
        expect(db.upsert).toHaveBeenCalledExactlyOnceWith(upsertArgs);
    });

    it('accepts an empty JSON body and keeps an existing link', async () => {
        db.upsert.mockResolvedValue(key as never);

        const res = await request(app).put(tagPath).set(headers).send({});

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ restaurantTag: key });
        expect(db.upsert).toHaveBeenCalledExactlyOnceWith(upsertArgs);
    });

    it('retries the same upsert once after a duplicate key error', async () => {
        db.upsert.mockRejectedValueOnce(knownError('P2002')).mockResolvedValueOnce(key as never);

        const res = await request(app).put(tagPath).set(headers);

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ restaurantTag: key });
        expect(db.upsert).toHaveBeenCalledTimes(2);
        expect(db.upsert.mock.calls[1]).toEqual(db.upsert.mock.calls[0]);
    });

    it('returns 404 without retrying when the restaurant or tag is missing', async () => {
        db.upsert.mockRejectedValue(knownError('P2003'));

        const res = await request(app).put(tagPath).set(headers);

        expect(res.status).toBe(404);
        expect(res.body).toEqual({ error: 'Không tìm thấy quán hoặc thẻ' });
        expect(db.upsert).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['/0/tags/3', 'id'],
        ['/01/tags/3', 'id'],
        ['/abc/tags/3', 'id'],
        ['/5/tags/-1', 'tagId'],
        ['/5/tags/1.5', 'tagId'],
        ['/5/tags/2147483648', 'tagId'],
    ])('rejects invalid URL parameters %s before writing', async (suffix, field) => {
        const res = await request(app)
            .put(path + suffix)
            .set(headers);

        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({
            error: 'Tham số không hợp lệ',
            details: { fieldErrors: { [field]: [expect.any(String)] } },
        });
        expectNoWrite();
    });

    it.each([{ tagId: 9 }, { restaurantId: 5 }, { name: 'Ăn sáng' }])(
        'rejects unexpected body fields %o before writing',
        async (input) => {
            const res = await request(app).put(tagPath).set(headers).send(input);

            expect(res.status).toBe(400);
            expect(res.body.error).toBe('Dữ liệu không hợp lệ');
            expectNoWrite();
        },
    );
});

describe('DELETE /api/v1/admin/restaurants/:id/tags/:tagId', () => {
    it('returns an empty 204 on removal and when the same request is repeated', async () => {
        db.deleteMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });

        const first = await request(app).delete(tagPath).set(headers);
        const repeated = await request(app).delete(tagPath).set(headers);

        expect(first.status).toBe(204);
        expect(first.text).toBe('');
        expect(first.headers['cache-control']).toBe('no-store');
        expect(repeated.status).toBe(204);
        expect(repeated.text).toBe('');
        expect(db.deleteMany.mock.calls).toEqual([[{ where: key }], [{ where: key }]]);
    });

    it.each([
        ['/0/tags/3', 'id'],
        ['/abc/tags/3', 'id'],
        ['/5/tags/2147483648', 'tagId'],
    ])('rejects invalid URL parameters %s before deleting', async (suffix, field) => {
        const res = await request(app)
            .delete(path + suffix)
            .set(headers);

        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({
            error: 'Tham số không hợp lệ',
            details: { fieldErrors: { [field]: [expect.any(String)] } },
        });
        expectNoWrite();
    });
});

describe.each(['put', 'delete'] as const)('%s restaurant tag protection', (method) => {
    it('requires a session before writing', async () => {
        const res = await request(app)[method](tagPath).set({ Origin: headers.Origin, 'X-CSRF-Protection': '1' });

        expect(res.status).toBe(401);
        expect(lookup).not.toHaveBeenCalled();
        expectNoWrite();
    });

    it('rejects regular users before writing', async () => {
        lookup.mockResolvedValue({ ...admin, role: 'USER' });

        const res = await request(app)[method](tagPath).set(headers);

        expect(res.status).toBe(403);
        expectNoWrite();
    });

    it('requires CSRF headers before looking up the session or writing', async () => {
        const res = await request(app)[method](tagPath).set('Cookie', cookie);

        expect(res.status).toBe(403);
        expect(lookup).not.toHaveBeenCalled();
        expectNoWrite();
    });

    it('returns a generic server error for an unexpected database error', async () => {
        db.upsert.mockRejectedValue(new Error('Private database error'));
        db.deleteMany.mockRejectedValue(new Error('Private database error'));
        vi.spyOn(console, 'error').mockImplementation(() => undefined);

        const res = await request(app)[method](tagPath).set(headers);

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ error: 'Lỗi máy chủ' });
        expect(JSON.stringify(res.body)).not.toContain('Private');
    });
});

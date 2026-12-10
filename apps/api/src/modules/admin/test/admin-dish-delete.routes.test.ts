// Verify admin dish deletion through the router with Prisma mocked, including the in-use guard
import { Prisma } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../../app.js';
import { prisma } from '../../../database/prisma.js';
import { getUserBySessionToken } from '../../auth/services/auth.service.js';

const tx = vi.hoisted(() => ({
    dish: { findUnique: vi.fn(), delete: vi.fn() },
    recipe: { count: vi.fn() },
    itineraryStop: { count: vi.fn() },
}));

vi.mock('../../../database/prisma.js', () => ({
    prisma: { $transaction: vi.fn((run: (client: typeof tx) => unknown) => run(tx)) },
}));
vi.mock('../../auth/services/auth.service.js', () => ({ getUserBySessionToken: vi.fn() }));

const app = createApp();
const lookup = vi.mocked(getUserBySessionToken);
const admin = { id: 7, email: 'an@example.com', name: 'An', role: 'ADMIN' as const };
const headers = { Cookie: 'token=admin-session', Origin: 'test-origin', 'X-CSRF-Protection': '1' };
const path = '/api/v1/admin/dishes';
const deletePath = path + '/3';

function knownError(code: string) {
    return new Prisma.PrismaClientKnownRequestError('db error', { code, clientVersion: 'test' });
}

beforeEach(() => {
    lookup.mockResolvedValue(admin);
    tx.dish.findUnique.mockResolvedValue({ id: 3 });
    tx.recipe.count.mockResolvedValue(0);
    tx.itineraryStop.count.mockResolvedValue(0);
    tx.dish.delete.mockResolvedValue({ id: 3 });
});

describe('DELETE /api/v1/admin/dishes/:id', () => {
    it('deletes an unused dish and returns 204 without caching', async () => {
        const res = await request(app).delete(deletePath).set(headers);

        expect(res.status).toBe(204);
        expect(res.headers['cache-control']).toBe('no-store');
        expect(res.text).toBe('');
        expect(tx.recipe.count).toHaveBeenCalledWith({ where: { dishId: 3 } });
        expect(tx.itineraryStop.count).toHaveBeenCalledWith({ where: { dishId: 3 } });
        expect(tx.dish.delete).toHaveBeenCalledExactlyOnceWith({ where: { id: 3 } });
    });

    it('returns 404 when the dish does not exist', async () => {
        tx.dish.findUnique.mockResolvedValue(null);

        const res = await request(app).delete(deletePath).set(headers);

        expect(res.status).toBe(404);
        expect(res.body).toEqual({ error: 'Không tìm thấy món ăn' });
        expect(tx.dish.delete).not.toHaveBeenCalled();
    });

    it.each([
        ['a recipe', 1, 0],
        ['an itinerary stop', 0, 2],
    ])('returns 409 and keeps the dish while %s still uses it', async (_case, recipes, stops) => {
        tx.recipe.count.mockResolvedValue(recipes);
        tx.itineraryStop.count.mockResolvedValue(stops);

        const res = await request(app).delete(deletePath).set(headers);

        expect(res.status).toBe(409);
        expect(res.body).toEqual({ error: 'Món ăn đang được sử dụng' });
        expect(tx.dish.delete).not.toHaveBeenCalled();
    });

    it.each(['P2003', 'P2014'])('maps a foreign key race (%s) to 409', async (code) => {
        tx.dish.delete.mockRejectedValue(knownError(code));

        const res = await request(app).delete(deletePath).set(headers);

        expect(res.status).toBe(409);
        expect(res.body).toEqual({ error: 'Món ăn đang được sử dụng' });
    });

    it('maps a dish deleted meanwhile (P2025) to 404', async () => {
        tx.dish.delete.mockRejectedValue(knownError('P2025'));

        const res = await request(app).delete(deletePath).set(headers);

        expect(res.status).toBe(404);
        expect(res.body).toEqual({ error: 'Không tìm thấy món ăn' });
    });

    it.each(['0', '-1', '01', '1.5', 'abc', '2147483648'])('rejects invalid id %s before deleting', async (id) => {
        const res = await request(app).delete(`${path}/${id}`).set(headers);

        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({
            error: 'Tham số không hợp lệ',
            details: { fieldErrors: { id: [expect.any(String)] } },
        });
        expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('requires a session before deleting', async () => {
        const res = await request(app)
            .delete(deletePath)
            .set({ ...headers, Cookie: '' });

        expect(res.status).toBe(401);
        expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects regular users before deleting', async () => {
        lookup.mockResolvedValue({ ...admin, role: 'USER' });

        const res = await request(app).delete(deletePath).set(headers);

        expect(res.status).toBe(403);
        expect(res.body).toEqual({ error: 'Bạn không có quyền truy cập' });
        expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it.each([
        ['without the CSRF header', { Cookie: headers.Cookie, Origin: headers.Origin }],
        ['from another origin', { ...headers, Origin: 'https://evil.example' }],
    ])('rejects a request %s before deleting', async (_case, requestHeaders) => {
        const res = await request(app).delete(deletePath).set(requestHeaders);

        expect(res.status).toBe(403);
        expect(res.body).toEqual({ error: 'Yêu cầu không được phép' });
        expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('returns a generic server error for an unexpected database error', async () => {
        tx.dish.delete.mockRejectedValue(new Error('Private database error'));
        vi.spyOn(console, 'error').mockImplementation(() => undefined);

        const res = await request(app).delete(deletePath).set(headers);

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ error: 'Lỗi máy chủ' });
    });
});

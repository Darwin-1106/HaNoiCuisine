// Verify admin itinerary deletion through the router with Prisma mocked
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../../app.js';
import { prisma } from '../../../database/prisma.js';
import { getUserBySessionToken } from '../../auth/services/auth.service.js';

vi.mock('../../../database/prisma.js', () => ({
    prisma: {
        itinerary: { deleteMany: vi.fn() },
    },
}));
vi.mock('../../auth/services/auth.service.js', () => ({ getUserBySessionToken: vi.fn() }));

const app = createApp();
const db = vi.mocked(prisma.itinerary);
const lookup = vi.mocked(getUserBySessionToken);
const admin = { id: 7, email: 'an@example.com', name: 'An', role: 'ADMIN' as const };
const headers = { Cookie: 'token=admin-session', Origin: 'test-origin', 'X-CSRF-Protection': '1' };
const path = '/api/v1/admin/itineraries';
const deletePath = path + '/3';

beforeEach(() => {
    lookup.mockResolvedValue(admin);
});

describe('DELETE /api/v1/admin/itineraries/:id', () => {
    it('deletes the itinerary and returns 204 without caching', async () => {
        db.deleteMany.mockResolvedValue({ count: 1 });

        const res = await request(app).delete(deletePath).set(headers);

        expect(res.status).toBe(204);
        expect(res.headers['cache-control']).toBe('no-store');
        expect(res.text).toBe('');
        expect(db.deleteMany).toHaveBeenCalledExactlyOnceWith({ where: { id: 3 } });
    });

    it('returns 404 when the itinerary does not exist', async () => {
        db.deleteMany.mockResolvedValue({ count: 0 });

        const res = await request(app).delete(deletePath).set(headers);

        expect(res.status).toBe(404);
        expect(res.body).toEqual({ error: 'Không tìm thấy lộ trình' });
        expect(db.deleteMany).toHaveBeenCalledExactlyOnceWith({ where: { id: 3 } });
    });

    it.each(['0', '-1', '01', '1.5', 'abc', '2147483648'])('rejects invalid id %s before deleting', async (id) => {
        const res = await request(app).delete(`${path}/${id}`).set(headers);

        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({
            error: 'Tham số không hợp lệ',
            details: { fieldErrors: { id: [expect.any(String)] } },
        });
        expect(db.deleteMany).not.toHaveBeenCalled();
    });

    it('requires a session before deleting', async () => {
        const res = await request(app)
            .delete(deletePath)
            .set({ ...headers, Cookie: '' });

        expect(res.status).toBe(401);
        expect(db.deleteMany).not.toHaveBeenCalled();
    });

    it('rejects regular users before deleting', async () => {
        lookup.mockResolvedValue({ ...admin, role: 'USER' });

        const res = await request(app).delete(deletePath).set(headers);

        expect(res.status).toBe(403);
        expect(res.body).toEqual({ error: 'Bạn không có quyền truy cập' });
        expect(db.deleteMany).not.toHaveBeenCalled();
    });

    it.each([
        ['without the CSRF header', { Cookie: headers.Cookie, Origin: headers.Origin }],
        ['from another origin', { ...headers, Origin: 'https://evil.example' }],
    ])('rejects a request %s before deleting', async (_case, requestHeaders) => {
        const res = await request(app).delete(deletePath).set(requestHeaders);

        expect(res.status).toBe(403);
        expect(res.body).toEqual({ error: 'Yêu cầu không được phép' });
        expect(db.deleteMany).not.toHaveBeenCalled();
    });

    it('returns a generic server error for an unexpected database error', async () => {
        db.deleteMany.mockRejectedValue(new Error('Private database error'));
        vi.spyOn(console, 'error').mockImplementation(() => undefined);

        const res = await request(app).delete(deletePath).set(headers);

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ error: 'Lỗi máy chủ' });
    });
});

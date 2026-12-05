// Lookup routes tests: district and tag lists, cache headers and errors with the service mocked
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../../app.js';
import * as lookupService from '../services/lookup.service.js';

vi.mock('../services/lookup.service.js', () => ({
    listDistricts: vi.fn(),
    listTags: vi.fn(),
}));

const service = vi.mocked(lookupService);
const app = createApp();

const endpoints = [
    {
        path: '/api/v1/districts',
        list: service.listDistricts,
        items: [
            { id: 2, name: 'Ba Đình', slug: 'ba-dinh' },
            { id: 1, name: 'Hoàn Kiếm', slug: 'hoan-kiem' },
        ],
    },
    {
        path: '/api/v1/tags',
        list: service.listTags,
        items: [
            { id: 3, name: 'Ăn sáng', slug: 'an-sang' },
            { id: 1, name: 'Vỉa hè', slug: 'via-he' },
        ],
    },
];

describe.each(endpoints)('GET $path', ({ path, list, items }) => {
    it('returns the items without requiring a session', async () => {
        list.mockResolvedValue(items);

        const res = await request(app).get(path);

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ items });
        expect(list).toHaveBeenCalledOnce();
    });

    it('lets clients cache the public list', async () => {
        list.mockResolvedValue([]);

        const res = await request(app).get(path);

        expect(res.status).toBe(200);
        expect(res.body).toEqual({ items: [] });
        expect(res.headers['cache-control']).toBe('public, max-age=300');
    });

    it('returns 500 without leaking internal errors', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        list.mockRejectedValue(new Error('database is down'));

        const res = await request(app).get(path);

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ error: 'Lỗi máy chủ' });
        expect(res.headers['cache-control']).not.toBe('public, max-age=300');
    });

    it('does not accept writes', async () => {
        const res = await request(app)
            .post(path)
            .set('Origin', 'test-origin')
            .set('X-CSRF-Protection', '1')
            .send({ name: 'Mới', slug: 'moi' });

        expect(res.status).toBe(404);
        expect(list).not.toHaveBeenCalled();
    });
});

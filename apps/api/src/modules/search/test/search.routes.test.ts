// Search routes tests: query validation, results, cache headers and errors with the service mocked
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../../app.js';
import * as searchService from '../services/search.service.js';

vi.mock('../services/search.service.js', () => ({
    search: vi.fn(),
}));

const service = vi.mocked(searchService);
const app = createApp();

const results = {
    restaurants: [{ name: 'Phở Bát Đàn', slug: 'pho-bat-dan' }],
    dishes: [{ name: 'Phở bò', slug: 'pho-bo' }],
    recipes: [{ title: 'Phở bò tái', slug: 'pho-bo-tai' }],
    articles: [{ title: 'Lịch sử phở', slug: 'lich-su-pho' }],
};

describe('GET /api/v1/search', () => {
    it('returns grouped results without requiring a session', async () => {
        service.search.mockResolvedValue(results);

        const res = await request(app).get('/api/v1/search').query({ q: 'phở' });

        expect(res.status).toBe(200);
        expect(res.body).toEqual(results);
        expect(service.search).toHaveBeenCalledWith('phở');
    });

    it('trims the query before searching', async () => {
        service.search.mockResolvedValue({ restaurants: [], dishes: [], recipes: [], articles: [] });

        const res = await request(app).get('/api/v1/search').query({ q: '  bún chả  ' });

        expect(res.status).toBe(200);
        expect(service.search).toHaveBeenCalledWith('bún chả');
    });

    it('accepts a query of exactly 100 characters', async () => {
        service.search.mockResolvedValue({ restaurants: [], dishes: [], recipes: [], articles: [] });

        const res = await request(app)
            .get('/api/v1/search')
            .query({ q: 'a'.repeat(100) });

        expect(res.status).toBe(200);
        expect(service.search).toHaveBeenCalledWith('a'.repeat(100));
    });

    it('lets clients cache the public results briefly', async () => {
        service.search.mockResolvedValue(results);

        const res = await request(app).get('/api/v1/search').query({ q: 'phở' });

        expect(res.headers['cache-control']).toBe('public, max-age=60');
    });

    it.each([
        { name: 'missing', query: {} },
        { name: 'empty', query: { q: '' } },
        { name: 'only spaces', query: { q: '   ' } },
        { name: 'longer than 100 characters', query: { q: 'a'.repeat(101) } },
        { name: 'repeated', query: 'q=pho&q=bun' },
    ])('returns 400 when q is $name', async ({ query }) => {
        const res = await request(app).get('/api/v1/search').query(query);

        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Tham số không hợp lệ');
        expect(res.body.details.fieldErrors.q).toBeDefined();
        expect(service.search).not.toHaveBeenCalled();
    });

    it('returns 500 without leaking internal errors', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        service.search.mockRejectedValue(new Error('database is down'));

        const res = await request(app).get('/api/v1/search').query({ q: 'phở' });

        expect(res.status).toBe(500);
        expect(res.body).toEqual({ error: 'Lỗi máy chủ' });
        expect(res.headers['cache-control']).not.toBe('public, max-age=60');
    });

    it('does not accept writes', async () => {
        const res = await request(app)
            .post('/api/v1/search')
            .set('Origin', 'test-origin')
            .set('X-CSRF-Protection', '1')
            .send({ q: 'phở' });

        expect(res.status).toBe(404);
        expect(service.search).not.toHaveBeenCalled();
    });
});

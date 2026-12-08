// Fresh public dish reader tests: uncached fetch by encoded slug, invalid slugs skipped, failures become null
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { phoBoDetail } from '@/test/fixtures';
import { getFreshPublicDish } from '../public-dish';

const fetchMock = vi.fn();

function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

beforeEach(() => {
    vi.stubEnv('API_BASE_URL', 'http://api.test');
    vi.stubGlobal('fetch', fetchMock);
});

describe('getFreshPublicDish', () => {
    it('fetches the public dish without caching', async () => {
        fetchMock.mockResolvedValue(json(200, phoBoDetail));

        await expect(getFreshPublicDish('pho-bo')).resolves.toEqual(phoBoDetail);
        expect(fetchMock).toHaveBeenCalledWith('http://api.test/api/v1/dishes/pho-bo', { cache: 'no-store' });
    });

    it('skips slugs that do not match the slug pattern', async () => {
        await expect(getFreshPublicDish('../admin')).resolves.toBeNull();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('returns null on errors, malformed bodies and network failures', async () => {
        fetchMock.mockResolvedValueOnce(json(404, { error: 'Không tìm thấy món ăn' }));
        await expect(getFreshPublicDish('pho-bo')).resolves.toBeNull();

        fetchMock.mockResolvedValueOnce(json(200, { name: 'Phở bò' }));
        await expect(getFreshPublicDish('pho-bo')).resolves.toBeNull();

        fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
        await expect(getFreshPublicDish('pho-bo')).resolves.toBeNull();
    });
});

// Server API helper tests: query building, cached public reads, 404 handling and cookie-forwarding user reads
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, FALLBACK_ERROR } from '../errors';
import { apiGet, apiGetAsUser, apiGetOrNull, buildPath, PUBLIC_REVALIDATE_SECONDS } from '../server';

const cookieGet = vi.fn();

vi.mock('next/headers', () => ({
    cookies: async () => ({ get: cookieGet }),
}));

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

beforeEach(() => {
    vi.stubEnv('API_BASE_URL', 'http://api.test');
    vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('buildPath', () => {
    it('returns the bare path without a query', () => {
        expect(buildPath('/dishes')).toBe('/dishes');
        expect(buildPath('/dishes', {})).toBe('/dishes');
    });

    it('skips undefined, null and empty values', () => {
        expect(buildPath('/restaurants', { district: undefined, dish: null, q: '', page: 2 })).toBe(
            '/restaurants?page=2',
        );
    });

    it('keeps zero and encodes values', () => {
        expect(buildPath('/search', { q: 'bún chả & phở', maxPrice: 0 })).toBe(
            '/search?q=b%C3%BAn+ch%E1%BA%A3+%26+ph%E1%BB%9F&maxPrice=0',
        );
    });

    it('returns the bare path when every value is empty', () => {
        expect(buildPath('/dishes', { q: '', tag: undefined })).toBe('/dishes');
    });
});

describe('apiGet', () => {
    it('calls API_BASE_URL with the query and the revalidate option', async () => {
        fetchMock.mockResolvedValue(jsonResponse({ items: [] }));

        await expect(apiGet('/dishes', { q: 'phở', page: 2 })).resolves.toEqual({ items: [] });

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith('http://api.test/api/v1/dishes?q=ph%E1%BB%9F&page=2', {
            next: { revalidate: PUBLIC_REVALIDATE_SECONDS },
        });
        expect(PUBLIC_REVALIDATE_SECONDS).toBe(60);
    });

    it('normalises a trailing slash in API_BASE_URL', async () => {
        vi.stubEnv('API_BASE_URL', 'http://api.test/');
        fetchMock.mockResolvedValue(jsonResponse([]));

        await apiGet('/seasons');

        expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/v1/seasons');
    });

    it('throws before fetching when API_BASE_URL is missing', async () => {
        vi.stubEnv('API_BASE_URL', undefined);

        await expect(apiGet('/dishes')).rejects.toThrow('Missing required environment variable: API_BASE_URL');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('throws an ApiError with the API message and field errors', async () => {
        fetchMock.mockResolvedValue(
            jsonResponse(
                { error: 'Dữ liệu không hợp lệ', details: { formErrors: [], fieldErrors: { q: ['Quá dài'] } } },
                400,
            ),
        );

        const error = await apiGet('/search', { q: 'x' }).catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({ status: 400, message: 'Dữ liệu không hợp lệ', fieldErrors: { q: ['Quá dài'] } });
    });

    it('uses the fallback message when the error body is not JSON', async () => {
        fetchMock.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));

        await expect(apiGet('/dishes')).rejects.toMatchObject({ status: 502, message: FALLBACK_ERROR });
    });
});

describe('apiGetOrNull', () => {
    it('returns the data on success and forwards the query', async () => {
        fetchMock.mockResolvedValue(jsonResponse({ slug: 'pho-bo' }));

        await expect(apiGetOrNull('/dishes/pho-bo', { page: 1 })).resolves.toEqual({ slug: 'pho-bo' });
        expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/v1/dishes/pho-bo?page=1');
    });

    it('returns null on 404', async () => {
        fetchMock.mockResolvedValue(jsonResponse({ error: 'Không tìm thấy' }, 404));

        await expect(apiGetOrNull('/dishes/khong-co')).resolves.toBeNull();
    });

    it.each([400, 500])('rethrows a %s error', async (status) => {
        fetchMock.mockResolvedValue(jsonResponse({ error: 'Lỗi' }, status));

        await expect(apiGetOrNull('/dishes/pho-bo')).rejects.toMatchObject({ status, message: 'Lỗi' });
    });

    it('rethrows network errors', async () => {
        fetchMock.mockRejectedValue(new TypeError('fetch failed'));

        await expect(apiGetOrNull('/dishes/pho-bo')).rejects.toThrow('fetch failed');
    });
});

describe('apiGetAsUser', () => {
    it('returns null without fetching when there is no session cookie', async () => {
        cookieGet.mockReturnValue(undefined);

        await expect(apiGetAsUser('/auth/me')).resolves.toBeNull();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('returns null without fetching when the session cookie is empty', async () => {
        cookieGet.mockReturnValue({ name: 'token', value: '' });

        await expect(apiGetAsUser('/auth/me')).resolves.toBeNull();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('forwards only the session cookie and never caches', async () => {
        cookieGet.mockImplementation((name: string) => (name === 'token' ? { name, value: 'abc.def' } : undefined));
        fetchMock.mockResolvedValue(jsonResponse({ user: { id: 1 } }));

        await expect(apiGetAsUser('/me/favorites', { page: 2, q: '' })).resolves.toEqual({ user: { id: 1 } });

        expect(cookieGet).toHaveBeenCalledWith('token');
        expect(fetchMock).toHaveBeenCalledWith('http://api.test/api/v1/me/favorites?page=2', {
            headers: { Cookie: 'token=abc.def' },
            cache: 'no-store',
        });
    });

    it('returns null when the API answers 401', async () => {
        cookieGet.mockReturnValue({ name: 'token', value: 'expired' });
        fetchMock.mockResolvedValue(jsonResponse({ error: 'Chưa đăng nhập' }, 401));

        await expect(apiGetAsUser('/auth/me')).resolves.toBeNull();
    });

    it('uses the __Host- prefixed cookie in production', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.resetModules();
        const prod = await import('../server');
        cookieGet.mockImplementation((name: string) =>
            name === '__Host-token' ? { name, value: 'prod.jwt' } : { name, value: 'dev.jwt' },
        );
        fetchMock.mockResolvedValue(jsonResponse({ user: { id: 2 } }));

        await prod.apiGetAsUser('/auth/me');

        expect(prod.AUTH_COOKIE).toBe('__Host-token');
        expect(cookieGet).toHaveBeenCalledWith('__Host-token');
        expect(fetchMock.mock.calls[0][1]).toEqual({ headers: { Cookie: '__Host-token=prod.jwt' }, cache: 'no-store' });
    });

    it.each([403, 404, 500])('throws an ApiError on %s', async (status) => {
        cookieGet.mockReturnValue({ name: 'token', value: 'abc' });
        fetchMock.mockResolvedValue(jsonResponse({ error: 'Không được phép' }, status));

        await expect(apiGetAsUser('/admin/status')).rejects.toMatchObject({
            name: 'ApiError',
            status,
            message: 'Không được phép',
        });
    });
});

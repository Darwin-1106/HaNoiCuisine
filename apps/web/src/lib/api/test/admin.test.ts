// Admin reader tests: cookie forwarding, no-store, query clamping, null on 401, notFound on 404 and sign-in redirects
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    adminSignInPath,
    getAdminArticle,
    getAdminArticles,
    getAdminDishes,
    getAdminDistricts,
    getAdminRestaurant,
    getAdminRestaurants,
    getAdminReviews,
    getAdminSeasons,
    getAdminStatus,
    getAdminUsers,
    orSignIn,
    parseAdminId,
} from '../admin';
import { ApiError } from '../errors';

const cookieGet = vi.fn();

vi.mock('next/headers', () => ({
    cookies: async () => ({ get: cookieGet }),
}));

vi.mock('next/navigation', () => ({
    notFound: () => {
        throw new Error('NEXT_NOT_FOUND');
    },
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
}));

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const userInit = { headers: { Cookie: 'token=abc' }, cache: 'no-store' };

beforeEach(() => {
    vi.stubEnv('API_BASE_URL', 'http://api.test');
    vi.stubGlobal('fetch', fetchMock);
    cookieGet.mockReturnValue({ value: 'abc' });
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('admin list readers', () => {
    it('forwards only the session cookie, never caches and passes page and limit', async () => {
        const body = { items: [], total: 7, page: 2, limit: 5 };
        fetchMock.mockImplementation(async () => jsonResponse(body));

        await expect(getAdminRestaurants({ page: 2, limit: 5 })).resolves.toEqual(body);

        expect(cookieGet).toHaveBeenCalledWith('token');
        expect(fetchMock).toHaveBeenCalledWith('http://api.test/api/v1/admin/restaurants?page=2&limit=5', userInit);
    });

    it('drops out-of-range page and limit values instead of sending them', async () => {
        fetchMock.mockImplementation(async () => jsonResponse({ items: [], total: 0, page: 1, limit: 12 }));

        await getAdminReviews({ page: 0, limit: 51 });
        await getAdminArticles({ page: 10_001, limit: 1.5 });

        expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/v1/admin/reviews');
        expect(fetchMock.mock.calls[1][0]).toBe('http://api.test/api/v1/admin/articles');
    });

    it('trims q, omits it when blank and caps it at 100 characters', async () => {
        fetchMock.mockImplementation(async () => jsonResponse({ items: [], total: 0, page: 1, limit: 12 }));

        await getAdminDishes({ q: '  phở  ', limit: 50 });
        await getAdminUsers({ q: '   ' });
        await getAdminDishes({ q: 'a'.repeat(150) });

        expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/v1/admin/dishes?limit=50&q=ph%E1%BB%9F');
        expect(fetchMock.mock.calls[1][0]).toBe('http://api.test/api/v1/admin/users');
        expect(fetchMock.mock.calls[2][0]).toBe(`http://api.test/api/v1/admin/dishes?q=${'a'.repeat(100)}`);
    });

    it('unwraps the items of districts and seasons', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ items: [{ id: 1, name: 'Hoàn Kiếm', slug: 'hoan-kiem' }] }));
        fetchMock.mockResolvedValueOnce(jsonResponse({ items: [{ id: 4, name: 'Đông', slug: 'dong', dishCount: 2 }] }));

        await expect(getAdminDistricts()).resolves.toEqual([{ id: 1, name: 'Hoàn Kiếm', slug: 'hoan-kiem' }]);
        await expect(getAdminSeasons()).resolves.toEqual([{ id: 4, name: 'Đông', slug: 'dong', dishCount: 2 }]);
        expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/v1/admin/districts');
        expect(fetchMock.mock.calls[1][0]).toBe('http://api.test/api/v1/admin/seasons');
    });

    it('returns null without calling the API when there is no session cookie', async () => {
        cookieGet.mockReturnValue(undefined);

        await expect(getAdminRestaurants()).resolves.toBeNull();
        await expect(getAdminDistricts()).resolves.toBeNull();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('returns null when the API answers 401 (expired session)', async () => {
        fetchMock.mockImplementation(async () => jsonResponse({ error: 'Bạn chưa đăng nhập' }, 401));

        await expect(getAdminStatus()).resolves.toBeNull();
        await expect(getAdminSeasons()).resolves.toBeNull();
    });

    it('throws the API error for a non-admin (403)', async () => {
        fetchMock.mockImplementation(async () => jsonResponse({ error: 'Bạn không có quyền truy cập' }, 403));

        await expect(getAdminReviews()).rejects.toMatchObject({ status: 403, message: 'Bạn không có quyền truy cập' });
    });
});

describe('admin detail readers', () => {
    it('unwraps the entity from its response key', async () => {
        const restaurant = { id: 3, name: 'Phở Thìn', dishes: [] };
        fetchMock.mockImplementation(async () => jsonResponse({ restaurant }));

        await expect(getAdminRestaurant(3)).resolves.toEqual(restaurant);
        expect(fetchMock).toHaveBeenCalledWith('http://api.test/api/v1/admin/restaurants/3', userInit);
    });

    it('calls notFound for a 404 or 400 from the API', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'Không tìm thấy bài viết' }, 404));
        fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'Tham số không hợp lệ' }, 400));

        await expect(getAdminArticle(9)).rejects.toThrow('NEXT_NOT_FOUND');
        await expect(getAdminArticle(9)).rejects.toThrow('NEXT_NOT_FOUND');
    });

    it('calls notFound for an invalid id without calling the API', async () => {
        await expect(getAdminRestaurant(0)).rejects.toThrow('NEXT_NOT_FOUND');
        await expect(getAdminRestaurant(2_147_483_648)).rejects.toThrow('NEXT_NOT_FOUND');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('returns null on 401 and rethrows server errors', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'Bạn chưa đăng nhập' }, 401));
        fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'Lỗi máy chủ' }, 500));

        await expect(getAdminRestaurant(1)).resolves.toBeNull();
        await expect(getAdminRestaurant(1)).rejects.toBeInstanceOf(ApiError);
    });
});

describe('admin helpers', () => {
    it('builds the sign-in path with an encoded next', () => {
        expect(adminSignInPath('/admin/danh-gia?page=2')).toBe('/admin/dang-nhap?next=%2Fadmin%2Fdanh-gia%3Fpage%3D2');
    });

    it('orSignIn returns the value or redirects to sign-in when null', () => {
        expect(orSignIn({ total: 1 }, '/admin')).toEqual({ total: 1 });
        expect(() => orSignIn(null, '/admin/quan-an')).toThrow(
            'NEXT_REDIRECT /admin/dang-nhap?next=%2Fadmin%2Fquan-an',
        );
    });

    it('parseAdminId accepts only canonical positive ids within the API range', () => {
        expect(parseAdminId('12')).toBe(12);
        expect(parseAdminId(['5', '6'])).toBe(5);
        expect(parseAdminId('2147483647')).toBe(2_147_483_647);
        for (const bad of ['0', '012', '-1', '1.5', 'abc', '', '2147483648', undefined]) {
            expect(parseAdminId(bad)).toBeNull();
        }
    });
});

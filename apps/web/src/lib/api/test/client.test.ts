// Browser apiFetch tests: same-origin path, CSRF header on unsafe methods, JSON bodies, 204 and error handling
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '../client';
import { ApiError, FALLBACK_ERROR } from '../errors';

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function lastInit(): RequestInit & { headers: Headers } {
    return fetchMock.mock.calls.at(-1)?.[1];
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('apiFetch', () => {
    it('GETs the same-origin /api/v1 path with credentials and no CSRF header', async () => {
        fetchMock.mockResolvedValue(jsonResponse({ user: { id: 1 } }));

        await expect(apiFetch('/auth/me')).resolves.toEqual({ user: { id: 1 } });

        expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/auth/me');
        const init = lastInit();
        expect(init.method).toBe('GET');
        expect(init.credentials).toBe('same-origin');
        expect(init.headers.has('X-CSRF-Protection')).toBe(false);
        expect(init.headers.has('Content-Type')).toBe(false);
        expect(init.body).toBeUndefined();
    });

    it.each(['get', 'HEAD', 'options'])('does not add the CSRF header for the safe method %s', async (method) => {
        fetchMock.mockResolvedValue(jsonResponse({}));

        await apiFetch('/x', { method });

        expect(lastInit().headers.has('X-CSRF-Protection')).toBe(false);
        expect(lastInit().method).toBe(method.toUpperCase());
    });

    it.each(['POST', 'put', 'PATCH', 'delete'])('adds the CSRF header for the unsafe method %s', async (method) => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

        await apiFetch('/x', { method });

        expect(lastInit().headers.get('X-CSRF-Protection')).toBe('1');
        expect(lastInit().method).toBe(method.toUpperCase());
    });

    it('serialises the json option and sets the content type', async () => {
        fetchMock.mockResolvedValue(jsonResponse({ review: { id: 3 } }, 201));

        const result = await apiFetch('/restaurants/pho-thin/reviews', {
            method: 'POST',
            json: { rating: 5, comment: 'Ngon' },
        });

        expect(result).toEqual({ review: { id: 3 } });
        const init = lastInit();
        expect(init.body).toBe(JSON.stringify({ rating: 5, comment: 'Ngon' }));
        expect(init.headers.get('Content-Type')).toBe('application/json');
        expect(init.headers.get('X-CSRF-Protection')).toBe('1');
        expect(init).not.toHaveProperty('json');
    });

    it('keeps caller headers and a raw body when no json is given', async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

        await apiFetch('/x', { method: 'POST', body: 'raw', headers: { Accept: 'text/plain' } });

        const init = lastInit();
        expect(init.body).toBe('raw');
        expect(init.headers.get('Accept')).toBe('text/plain');
        expect(init.headers.has('Content-Type')).toBe(false);
    });

    it('returns undefined on 204 without reading a body', async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

        await expect(apiFetch('/restaurants/pho-thin/favorite', { method: 'DELETE' })).resolves.toBeUndefined();
    });

    it('throws an ApiError with the API message and field errors', async () => {
        fetchMock.mockResolvedValue(
            jsonResponse(
                { error: 'Sai dữ liệu', details: { formErrors: [], fieldErrors: { rating: ['Bắt buộc'] } } },
                400,
            ),
        );

        const error = await apiFetch('/x', { method: 'POST', json: {} }).catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({ status: 400, message: 'Sai dữ liệu', fieldErrors: { rating: ['Bắt buộc'] } });
    });

    it('uses the fallback message when the error body is not JSON', async () => {
        fetchMock.mockResolvedValue(new Response('Bad gateway', { status: 502 }));

        await expect(apiFetch('/x')).rejects.toMatchObject({ status: 502, message: FALLBACK_ERROR });
    });
});

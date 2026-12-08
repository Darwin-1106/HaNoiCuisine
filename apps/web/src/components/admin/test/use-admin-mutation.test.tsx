// useAdminMutation tests: sends through apiFetch, tracks pending, refreshes on success, maps errors and field errors
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NETWORK_ERROR, SESSION_EXPIRED, useAdminMutation } from '../use-admin-mutation';

const refresh = vi.fn();

vi.mock('next/navigation', () => ({
    useRouter: () => ({ refresh, push: vi.fn() }),
}));

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
});

describe('useAdminMutation', () => {
    it('sends JSON with the CSRF header, returns data and refreshes the router', async () => {
        fetchMock.mockResolvedValue(jsonResponse({ tag: { id: 3, name: 'Ăn sáng', slug: 'an-sang' } }, 201));
        const { result } = renderHook(() => useAdminMutation());

        let outcome: Awaited<ReturnType<typeof result.current.run>> | undefined;
        await act(async () => {
            outcome = await result.current.run('/admin/tags', 'POST', { name: 'Ăn sáng', slug: 'an-sang' });
        });

        expect(outcome).toEqual({ ok: true, data: { tag: { id: 3, name: 'Ăn sáng', slug: 'an-sang' } } });
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('/api/v1/admin/tags');
        expect(init.method).toBe('POST');
        expect(init.body).toBe(JSON.stringify({ name: 'Ăn sáng', slug: 'an-sang' }));
        expect(new Headers(init.headers).get('X-CSRF-Protection')).toBe('1');
        expect(refresh).toHaveBeenCalledTimes(1);
        expect(result.current.pending).toBe(false);
        expect(result.current.error).toBeNull();
    });

    it('does not refresh when refresh is disabled', async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        const { result } = renderHook(() => useAdminMutation({ refresh: false }));

        await act(async () => {
            await result.current.run('/admin/reviews/1', 'DELETE');
        });

        expect(refresh).not.toHaveBeenCalled();
    });

    it('is pending while the request is in flight', async () => {
        let resolve: (value: Response) => void = () => undefined;
        fetchMock.mockReturnValue(new Promise<Response>((done) => (resolve = done)));
        const { result } = renderHook(() => useAdminMutation());

        let running: Promise<unknown> = Promise.resolve();
        act(() => {
            running = result.current.run('/admin/reviews/1', 'DELETE');
        });
        await waitFor(() => expect(result.current.pending).toBe(true));

        await act(async () => {
            resolve(new Response(null, { status: 204 }));
            await running;
        });
        expect(result.current.pending).toBe(false);
    });

    it('keeps the Vietnamese API message and localizes English field errors', async () => {
        fetchMock.mockResolvedValue(
            jsonResponse(
                {
                    error: 'Dữ liệu không hợp lệ',
                    details: {
                        formErrors: [],
                        fieldErrors: {
                            name: ['Too small: expected string to have >=1 characters'],
                            priceMax: ['Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu'],
                            phone: ['Too big'],
                        },
                    },
                },
                400,
            ),
        );
        const { result } = renderHook(() => useAdminMutation({ fieldMessages: { name: 'Nhập tên quán.' } }));

        let outcome: unknown;
        await act(async () => {
            outcome = await result.current.run('/admin/restaurants', 'POST', {});
        });

        expect(outcome).toEqual({ ok: false, status: 400 });
        expect(result.current.error).toBe('Dữ liệu không hợp lệ');
        expect(result.current.status).toBe(400);
        expect(result.current.fieldErrors).toEqual({
            name: 'Nhập tên quán.',
            priceMax: 'Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu',
            phone: 'Giá trị không hợp lệ.',
        });
        expect(refresh).not.toHaveBeenCalled();
    });

    it('explains an expired session on 401 and a network failure separately', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'Bạn chưa đăng nhập' }, 401));
        fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
        const { result } = renderHook(() => useAdminMutation());

        await act(async () => {
            await result.current.run('/admin/tags/1', 'PATCH', { name: 'x' });
        });
        expect(result.current.error).toBe(SESSION_EXPIRED);

        let outcome: unknown;
        await act(async () => {
            outcome = await result.current.run('/admin/tags/1', 'PATCH', { name: 'x' });
        });
        expect(outcome).toEqual({ ok: false, status: 0 });
        expect(result.current.error).toBe(NETWORK_ERROR);
    });

    it('reset clears the previous error', async () => {
        fetchMock.mockResolvedValue(jsonResponse({ error: 'Slug đã được sử dụng' }, 409));
        const { result } = renderHook(() => useAdminMutation());
        await act(async () => {
            await result.current.run('/admin/tags', 'POST', { name: 'a', slug: 'a' });
        });
        expect(result.current.error).toBe('Slug đã được sử dụng');

        act(() => result.current.reset());

        expect(result.current.error).toBeNull();
        expect(result.current.status).toBeNull();
    });
});

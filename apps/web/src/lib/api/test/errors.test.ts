// ApiError and toApiError tests: message, status and field errors from the API error body
import { describe, expect, it } from 'vitest';
import { ApiError, FALLBACK_ERROR, toApiError } from '../errors';

describe('ApiError', () => {
    it('keeps status, message, name and defaults field errors to empty', () => {
        const error = new ApiError(409, 'Đã tồn tại');

        expect(error).toBeInstanceOf(Error);
        expect(error).toMatchObject({ name: 'ApiError', status: 409, message: 'Đã tồn tại', fieldErrors: {} });
    });
});

describe('toApiError', () => {
    it('reads the error message and field errors', async () => {
        const res = new Response(
            JSON.stringify({
                error: 'Sai dữ liệu',
                details: { formErrors: [], fieldErrors: { email: ['Sai định dạng'] } },
            }),
            { status: 400 },
        );

        const error = await toApiError(res);

        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({ status: 400, message: 'Sai dữ liệu', fieldErrors: { email: ['Sai định dạng'] } });
    });

    it.each([
        ['a non-JSON body', 'Internal Server Error'],
        ['an empty body', ''],
        ['an empty error string', JSON.stringify({ error: '' })],
        ['a non-string error', JSON.stringify({ error: { code: 1 } })],
        ['a JSON null body', 'null'],
    ])('uses the fallback message for %s', async (_case, body) => {
        const error = await toApiError(new Response(body, { status: 500 }));

        expect(error).toMatchObject({ status: 500, message: FALLBACK_ERROR, fieldErrors: {} });
    });

    it('defaults field errors when details are missing', async () => {
        const error = await toApiError(new Response(JSON.stringify({ error: 'Quá nhiều yêu cầu' }), { status: 429 }));

        expect(error.fieldErrors).toEqual({});
        expect(error.message).toBe('Quá nhiều yêu cầu');
        expect(error.status).toBe(429);
    });
});

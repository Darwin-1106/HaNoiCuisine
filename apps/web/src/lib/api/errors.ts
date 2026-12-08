// API error type shared by the server and browser clients, built from the API's { error, details } body
import type { ApiErrorBody } from './types';

export class ApiError extends Error {
    readonly status: number;
    readonly fieldErrors: Record<string, string[]>;

    constructor(status: number, message: string, fieldErrors: Record<string, string[]> = {}) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.fieldErrors = fieldErrors;
    }
}

export const FALLBACK_ERROR = 'Đã có lỗi xảy ra, vui lòng thử lại.';

export async function toApiError(res: Response): Promise<ApiError> {
    const body = (await res.json().catch(() => null)) as Partial<ApiErrorBody> | null;
    const message = typeof body?.error === 'string' && body.error ? body.error : FALLBACK_ERROR;
    return new ApiError(res.status, message, body?.details?.fieldErrors ?? {});
}

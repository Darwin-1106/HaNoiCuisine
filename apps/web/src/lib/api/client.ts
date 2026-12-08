// Browser-side API calls through the same-origin /api proxy, adding the CSRF header on unsafe methods
import { toApiError } from './errors';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export async function apiFetch<T = undefined>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
    const { json, ...rest } = init;
    const method = (rest.method ?? 'GET').toUpperCase();
    const headers = new Headers(rest.headers);
    if (!SAFE_METHODS.has(method)) {
        headers.set('X-CSRF-Protection', '1');
    }
    let body = rest.body;
    if (json !== undefined) {
        headers.set('Content-Type', 'application/json');
        body = JSON.stringify(json);
    }
    const res = await fetch(`/api/v1${path}`, { ...rest, method, headers, body, credentials: 'same-origin' });
    if (!res.ok) {
        throw await toApiError(res);
    }
    if (res.status === 204) {
        return undefined as T;
    }
    return (await res.json()) as T;
}

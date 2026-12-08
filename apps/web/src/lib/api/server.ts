// Server-side API access: calls API_BASE_URL directly, caches public data briefly, never caches per-user data
import 'server-only';
import { cookies } from 'next/headers';
import { requireOriginEnv } from '../env';
import { ApiError, toApiError } from './errors';

export const AUTH_COOKIE = process.env.NODE_ENV === 'production' ? '__Host-token' : 'token';
export const PUBLIC_REVALIDATE_SECONDS = 60;

export type QueryValue = string | number | undefined | null;

export function buildPath(path: string, query: Record<string, QueryValue> = {}): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === null || value === '') {
            continue;
        }
        params.set(key, String(value));
    }
    const search = params.toString();
    return search ? `${path}?${search}` : path;
}

export async function apiGet<T>(path: string, query: Record<string, QueryValue> = {}): Promise<T> {
    const res = await fetch(`${requireOriginEnv('API_BASE_URL')}/api/v1${buildPath(path, query)}`, {
        next: { revalidate: PUBLIC_REVALIDATE_SECONDS },
    });
    if (!res.ok) {
        throw await toApiError(res);
    }
    return (await res.json()) as T;
}

export async function apiGetOrNull<T>(path: string, query: Record<string, QueryValue> = {}): Promise<T | null> {
    try {
        return await apiGet<T>(path, query);
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
            return null;
        }
        throw error;
    }
}

export async function apiGetAsUser<T>(path: string, query: Record<string, QueryValue> = {}): Promise<T | null> {
    const token = (await cookies()).get(AUTH_COOKIE)?.value;
    if (!token) {
        return null;
    }
    const res = await fetch(`${requireOriginEnv('API_BASE_URL')}/api/v1${buildPath(path, query)}`, {
        headers: { Cookie: `${AUTH_COOKIE}=${token}` },
        cache: 'no-store',
    });
    if (res.status === 401) {
        return null;
    }
    if (!res.ok) {
        throw await toApiError(res);
    }
    return (await res.json()) as T;
}

// Current user lookup for server components, deduplicated per request
import 'server-only';
import { cache } from 'react';
import { apiGetAsUser } from './api/server';
import type { PublicUser } from './api/types';

export const getCurrentUser = cache(async (): Promise<PublicUser | null> => {
    const data = await apiGetAsUser<{ user: PublicUser }>('/auth/me');
    return data?.user ?? null;
});

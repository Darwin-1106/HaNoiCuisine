// Server action that drops the cached restaurant detail after the signed-in reader changes their review
'use server';

import { revalidatePath } from 'next/cache';
import { readCurrentUser } from '@/components/layout/current-user';
import { getSlug } from '@/lib/search-params';

export async function revalidateRestaurant(slug: string): Promise<void> {
    const safeSlug = getSlug({ slug }, 'slug');
    if (!safeSlug || !(await readCurrentUser())) {
        return;
    }
    revalidatePath(`/quan-an/${safeSlug}`);
}

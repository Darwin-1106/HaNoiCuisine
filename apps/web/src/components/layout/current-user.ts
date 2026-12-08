// Current reader for layouts and pages: an API outage reads as signed out, Next control-flow errors still propagate
import 'server-only';
import { unstable_rethrow } from 'next/navigation';
import type { PublicUser } from '@/lib/api/types';
import { getCurrentUser } from '@/lib/auth';

export async function readCurrentUser(): Promise<PublicUser | null> {
    try {
        return await getCurrentUser();
    } catch (error) {
        unstable_rethrow(error);
        return null;
    }
}

// Where to go after admin sign-in: a safe same-origin path inside /admin, never back to the sign-in page
import { safeNextPath } from '@/lib/safe-path';

export const ADMIN_HOME = '/admin';
export const ADMIN_PATH_HEADER = 'x-admin-path';

export function adminNextPath(value: string | string[] | undefined | null): string {
    const path = safeNextPath(value, ADMIN_HOME);
    const pathname = path.split(/[?#]/)[0];
    const insideAdmin = pathname === ADMIN_HOME || pathname.startsWith(`${ADMIN_HOME}/`);
    const isSignIn = pathname === '/admin/dang-nhap' || pathname.startsWith('/admin/dang-nhap/');
    return insideAdmin && !isSignIn ? path : ADMIN_HOME;
}

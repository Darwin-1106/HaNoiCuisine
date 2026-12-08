// Admin sign-in page: redirects a signed-in admin straight to the panel, otherwise shows the sign-in form
import { redirect } from 'next/navigation';
import { AdminLogo } from '@/components/admin/logo';
import { adminMetadata } from '@/components/admin/metadata';
import { readCurrentUser } from '@/components/layout/current-user';
import { PatternBackground } from '@/components/ui/pattern-background';
import type { SearchParams } from '@/lib/search-params';
import { adminNextPath } from './next-path';
import { SignInForm } from './sign-in-form';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Đăng nhập', 'Đăng nhập khu vực quản trị HàNội Cuisine.');

export default async function AdminSignInPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const next = adminNextPath((await searchParams).next);
    const user = await readCurrentUser();
    if (user?.role === 'ADMIN') {
        redirect(next);
    }
    return (
        <main className="relative isolate flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16">
            <PatternBackground opacity="opacity-35" />
            <AdminLogo tone="default" />
            <SignInForm next={next} />
        </main>
    );
}

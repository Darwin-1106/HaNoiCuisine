// Admin panel layout: requires a signed-in admin, otherwise redirects to sign-in (back to the requested page) or shows a calm 403
import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AdminShell } from '@/components/admin/admin-shell';
import { adminButton } from '@/components/admin/button';
import { AdminLogo } from '@/components/admin/logo';
import { PatternBackground } from '@/components/ui/pattern-background';
import { adminSignInPath } from '@/lib/api/admin';
import { getCurrentUser } from '@/lib/auth';
import { ADMIN_PATH_HEADER, adminNextPath } from '../dang-nhap/next-path';

export const dynamic = 'force-dynamic';

export default async function AdminPanelLayout({ children }: Readonly<{ children: ReactNode }>) {
    const user = await getCurrentUser();
    if (!user) {
        const requested = (await headers()).get(ADMIN_PATH_HEADER);
        redirect(adminSignInPath(adminNextPath(requested)));
    }
    if (user.role !== 'ADMIN') {
        return (
            <main className="relative isolate flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24 text-center">
                <PatternBackground opacity="opacity-35" />
                <AdminLogo tone="default" />
                <div className="flex max-w-md flex-col gap-3 rounded-3xl bg-surface p-9 shadow-[0_12px_32px_rgba(43,29,20,0.14)]">
                    <p className="text-eyebrow font-medium text-ink-brand uppercase">Lỗi 403</p>
                    <h1 className="font-serif text-heading-s text-ink">Bạn không có quyền truy cập</h1>
                    <p className="text-ink-secondary">Khu vực này chỉ dành cho quản trị viên.</p>
                    <Link href="/" className={adminButton('primary', 'md', 'mt-2 self-center')}>
                        Về trang chủ
                    </Link>
                </div>
            </main>
        );
    }
    return <AdminShell userName={user.name}>{children}</AdminShell>;
}

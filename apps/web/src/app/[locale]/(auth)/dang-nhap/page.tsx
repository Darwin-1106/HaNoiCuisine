// Sign-in page: redirects readers who are already signed in, otherwise shows the sign-in form
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { readCurrentUser } from '@/components/layout/current-user';
import type { SearchParams } from '@/lib/search-params';
import { AuthShell } from '../_components/auth-shell';
import { LoginForm } from '../_components/login-form';
import { authNextPath } from '../_lib/next-path';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: 'Đăng nhập',
    description: 'Đăng nhập HàNội Cuisine để lưu quán yêu thích và viết đánh giá.',
    robots: { index: false },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const next = authNextPath((await searchParams).next);
    if (await readCurrentUser()) {
        redirect(next);
    }
    return (
        <AuthShell
            title="Chào mừng trở lại"
            intro="Đăng nhập để lưu quán và viết đánh giá."
            quote="“Ăn ở Hà Nội không cần vội. Ngồi xuống, gọi một bát phở, và nhìn phố đi qua.”"
            shortQuote="“Ăn ở Hà Nội không cần vội.”"
        >
            <LoginForm next={next} />
        </AuthShell>
    );
}

// Sign-up page: redirects readers who are already signed in, otherwise shows the sign-up form
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { readCurrentUser } from '@/components/layout/current-user';
import type { SearchParams } from '@/lib/search-params';
import { AuthShell } from '../_components/auth-shell';
import { RegisterForm } from '../_components/register-form';
import { authNextPath } from '../_lib/next-path';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: 'Đăng ký',
    description: 'Tạo tài khoản HàNội Cuisine miễn phí để lưu quán yêu thích và viết đánh giá.',
    robots: { index: false },
};

export default async function RegisterPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    const next = authNextPath((await searchParams).next);
    if (await readCurrentUser()) {
        redirect(next);
    }
    return (
        <AuthShell
            title="Tạo tài khoản"
            intro="Miễn phí. Chỉ cần tên, email và mật khẩu."
            quote="Lưu quán yêu thích, viết đánh giá và lên lộ trình ăn uống của riêng bạn."
            shortQuote="Lưu quán yêu thích, viết đánh giá."
        >
            <RegisterForm next={next} />
        </AuthShell>
    );
}

// Link back to the admin sign-in page that returns to the current admin path after signing in again
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function SignInAgainLink() {
    const pathname = usePathname() ?? '/admin/quan-an';
    return (
        <Link
            href={`/admin/dang-nhap?next=${encodeURIComponent(pathname)}`}
            className="font-semibold underline underline-offset-2"
        >
            Đăng nhập lại
        </Link>
    );
}

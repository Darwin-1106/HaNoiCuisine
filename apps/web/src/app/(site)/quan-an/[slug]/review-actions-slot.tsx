// Signed-in review and favorite controls for the restaurant page, or a sign-in prompt for anonymous readers
import Link from 'next/link';
import { signInHref } from '@/components/layout/nav-items';
import { FavoriteToggle } from './favorite-toggle';
import { OwnReview } from './own-review';
import type { Viewer } from './viewer';

type SlotProps = { slug: string; viewer: Viewer };

function restaurantPath(slug: string): string {
    return `/quan-an/${encodeURIComponent(slug)}`;
}

export function ReviewActionsSlot({ slug, viewer }: SlotProps) {
    const path = restaurantPath(slug);

    if (viewer.status === 'anonymous') {
        return (
            <p className="mt-5 rounded-2xl border border-line bg-surface px-4 py-3 text-sm/[22px] text-ink-secondary md:px-6">
                <Link
                    href={signInHref(path)}
                    className="font-semibold text-ink-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                    Đăng nhập
                </Link>{' '}
                để viết đánh giá và lưu quán yêu thích.
            </p>
        );
    }

    if (viewer.status === 'unavailable') {
        return (
            <p className="mt-5 text-sm/[22px] text-ink-secondary">
                Chưa tải được đánh giá của bạn. Vui lòng tải lại trang sau.
            </p>
        );
    }

    return (
        <div className="mt-5">
            <OwnReview slug={slug} path={path} initialReview={viewer.review} />
        </div>
    );
}

export function FavoriteSlot({ slug, viewer }: SlotProps) {
    if (viewer.status !== 'signed-in') {
        return null;
    }
    return (
        <div className="mt-4">
            <FavoriteToggle slug={slug} path={restaurantPath(slug)} initialSaved={viewer.saved} />
        </div>
    );
}

// Signed-in review and favorite controls for the restaurant page, or a sign-in prompt for anonymous readers
import { useLocale, useTranslations } from 'next-intl';
import { signInHref } from '@/components/layout/nav-items';
import { Link } from '@/i18n/navigation';
import { FavoriteToggle } from './favorite-toggle';
import { OwnReview } from './own-review';
import type { Viewer } from './viewer';

type SlotProps = { slug: string; viewer: Viewer };

function restaurantPath(slug: string): string {
    return `/quan-an/${encodeURIComponent(slug)}`;
}

export function ReviewActionsSlot({ slug, viewer }: SlotProps) {
    const t = useTranslations('restaurantDetail.viewer');
    const locale = useLocale();
    const path = restaurantPath(slug);

    if (viewer.status === 'anonymous') {
        return (
            <p className="mt-5 rounded-2xl border border-line bg-surface px-4 py-3 text-sm/[22px] text-ink-secondary md:px-6">
                {t.rich('signInPrompt', {
                    link: (chunks) => (
                        <Link
                            href={signInHref(path, locale)}
                            className="font-semibold text-ink-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                            {chunks}
                        </Link>
                    ),
                })}
            </p>
        );
    }

    if (viewer.status === 'unavailable') {
        return <p className="mt-5 text-sm/[22px] text-ink-secondary">{t('unavailable')}</p>;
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

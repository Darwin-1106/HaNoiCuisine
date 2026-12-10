// Public review list for a restaurant: newest first, initials avatar, stars, comment and a relative date
import { useLocale, useTranslations, type Locale } from 'next-intl';
import { RatingStars } from '@/components/ui/rating-stars';
import type { Review } from '@/lib/api/types';
import { formatDate, INTL_LOCALES } from '@/lib/format';

const UNITS: Array<{ unit: Intl.RelativeTimeFormatUnit; seconds: number }> = [
    { unit: 'year', seconds: 365 * 86_400 },
    { unit: 'month', seconds: 30 * 86_400 },
    { unit: 'week', seconds: 7 * 86_400 },
    { unit: 'day', seconds: 86_400 },
    { unit: 'hour', seconds: 3_600 },
    { unit: 'minute', seconds: 60 },
];

export function formatRelativeDate(iso: string, locale: Locale, justNow: string, now: Date = new Date()): string {
    const elapsed = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 1000));
    if (elapsed >= UNITS[0].seconds) {
        return formatDate(iso, locale);
    }
    const match = UNITS.find((item) => elapsed >= item.seconds);
    if (!match) {
        return justNow;
    }
    return new Intl.RelativeTimeFormat(INTL_LOCALES[locale], { numeric: 'always' }).format(
        -Math.floor(elapsed / match.seconds),
        match.unit,
    );
}

export function initials(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
        return '?';
    }
    const first = Array.from(words[0])[0];
    const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : '';
    return `${first}${last}`.toLocaleUpperCase('vi-VN');
}

export function ReviewList({ reviews, now }: { reviews: Review[]; now?: Date }) {
    const t = useTranslations('reviews.list');
    const locale = useLocale();
    if (reviews.length === 0) {
        return <p className="py-5 text-base/[26px] text-ink-secondary">{t('empty')}</p>;
    }
    const sorted = [...reviews].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    return (
        <ul aria-label={t('label')} className="flex flex-col">
            {sorted.map((review) => (
                <li key={review.id} className="flex gap-4 border-b border-line py-5">
                    <span
                        aria-hidden="true"
                        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-sm font-semibold text-ink-brand"
                    >
                        {initials(review.user.name)}
                    </span>
                    <div className="flex min-w-0 flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <p className="text-sm font-semibold text-ink">{review.user.name}</p>
                            <RatingStars value={review.rating} />
                            <time
                                dateTime={review.createdAt}
                                title={formatDate(review.createdAt, locale)}
                                className="text-xs font-medium tracking-[0.2px] text-ink-muted"
                            >
                                {formatRelativeDate(review.createdAt, locale, t('justNow'), now)}
                            </time>
                        </div>
                        {review.comment ? (
                            <p className="text-base/[26px] break-words text-ink-secondary">{review.comment}</p>
                        ) : null}
                    </div>
                </li>
            ))}
        </ul>
    );
}

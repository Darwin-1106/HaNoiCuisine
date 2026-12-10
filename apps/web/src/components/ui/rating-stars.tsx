// Star ratings: a five-star read-only row and the compact "★ 4,7 (12 đánh giá)" summary, in the current locale
import { Star } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { formatScore } from '@/lib/format';

const STARS = [1, 2, 3, 4, 5];

export function RatingStars({ value, size = 'sm' }: { value: number; size?: 'sm' | 'md' }) {
    const t = useTranslations('common.rating');
    const locale = useLocale();
    const rounded = Math.round(value);
    const pixels = size === 'md' ? 20 : 16;

    return (
        <span role="img" aria-label={t('stars', { score: formatScore(value, locale) })} className="inline-flex gap-0.5">
            {STARS.map((star) => (
                <Star
                    key={star}
                    aria-hidden="true"
                    size={pixels}
                    className={star <= rounded ? 'fill-rating text-rating' : 'text-line-strong'}
                />
            ))}
        </span>
    );
}

export function RatingSummary({
    average,
    count,
    compact = false,
}: {
    average: number | null;
    count: number;
    compact?: boolean;
}) {
    const t = useTranslations('common.rating');
    const locale = useLocale();
    if (average === null || count === 0) {
        return <span className="text-xs font-medium tracking-[0.2px] text-ink-muted">{t('none')}</span>;
    }
    return (
        <span className="inline-flex items-center gap-1">
            <Star aria-hidden="true" size={16} className="fill-rating text-rating" />
            <span className="text-sm font-semibold text-ink">
                <span className="sr-only">{t('average')} </span>
                {formatScore(average, locale)}
            </span>
            <span className="text-xs font-medium tracking-[0.2px] text-ink-muted">
                {compact ? `(${count})` : t('count', { count })}
            </span>
        </span>
    );
}

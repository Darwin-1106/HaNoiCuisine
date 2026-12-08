// Star ratings: a five-star read-only row and the compact "★ 4,7 (12 đánh giá)" summary from the design
import { Star } from 'lucide-react';

const STARS = [1, 2, 3, 4, 5];

function formatScore(value: number): string {
    return value.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function RatingStars({ value, size = 'sm' }: { value: number; size?: 'sm' | 'md' }) {
    const rounded = Math.round(value);
    const pixels = size === 'md' ? 20 : 16;

    return (
        <span role="img" aria-label={`${formatScore(value)} trên 5 sao`} className="inline-flex gap-0.5">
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
    if (average === null || count === 0) {
        return <span className="text-xs font-medium tracking-[0.2px] text-ink-muted">Chưa có đánh giá</span>;
    }
    return (
        <span className="inline-flex items-center gap-1">
            <Star aria-hidden="true" size={16} className="fill-rating text-rating" />
            <span className="text-sm font-semibold text-ink">
                <span className="sr-only">Điểm trung bình </span>
                {formatScore(average)}
            </span>
            <span className="text-xs font-medium tracking-[0.2px] text-ink-muted">
                {compact ? `(${count})` : `(${count} đánh giá)`}
            </span>
        </span>
    );
}

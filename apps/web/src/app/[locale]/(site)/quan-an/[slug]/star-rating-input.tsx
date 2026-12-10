// Star rating picker built on native radio inputs, so arrow keys, labels and screen readers work as usual
'use client';

import { Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';

const STARS = [1, 2, 3, 4, 5];

type StarRatingInputProps = {
    value: number;
    onChange: (value: number) => void;
    error?: string;
};

export function StarRatingInput({ value, onChange, error }: StarRatingInputProps) {
    const t = useTranslations('reviews.form');
    const name = useId();
    const errorId = `${name}-error`;
    const [hovered, setHovered] = useState(0);
    const shown = hovered || value;

    return (
        <fieldset aria-describedby={error ? errorId : undefined} className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold text-ink">{t('rating')}</legend>
            <div className="flex gap-1" onMouseLeave={() => setHovered(0)}>
                {STARS.map((star) => (
                    <label
                        key={star}
                        onMouseEnter={() => setHovered(star)}
                        className="flex size-10 cursor-pointer items-center justify-center rounded-full has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-brand"
                    >
                        <input
                            type="radio"
                            name={name}
                            value={star}
                            checked={value === star}
                            onChange={() => onChange(star)}
                            className="sr-only"
                        />
                        <Star
                            aria-hidden="true"
                            size={28}
                            className={star <= shown ? 'fill-rating text-rating' : 'text-line-input'}
                        />
                        <span className="sr-only">{t('star', { count: star })}</span>
                    </label>
                ))}
            </div>
            {error ? (
                <p id={errorId} className="text-xs font-medium tracking-[0.2px] text-ink-brand">
                    {error}
                </p>
            ) : null}
        </fieldset>
    );
}

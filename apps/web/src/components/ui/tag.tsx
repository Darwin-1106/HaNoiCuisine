// Small pill label for seasons, tags, difficulty and other short facts
import type { ReactNode } from 'react';

export type TagTone = 'neutral' | 'brand' | 'accent' | 'success';

const tones: Record<TagTone, string> = {
    neutral: 'bg-muted text-ink-secondary',
    brand: 'bg-brand-subtle text-ink-brand',
    accent: 'bg-accent-subtle text-ink-brand',
    success: 'bg-success-subtle text-ink-success',
};

export function Tag({ children, tone = 'neutral' }: { children: ReactNode; tone?: TagTone }) {
    return (
        <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium tracking-[0.2px] ${tones[tone]}`}
        >
            {children}
        </span>
    );
}

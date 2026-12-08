// Difficulty pill for recipe rows: Dễ (green), Trung bình (neutral), Khó (bronze)
import type { Difficulty } from '@/lib/api/admin-types';
import { difficultyLabel } from './recipe-values';

const tones: Record<Difficulty, string> = {
    EASY: 'bg-success-subtle text-ink-success',
    MEDIUM: 'bg-accent-subtle text-ink-secondary',
    HARD: 'bg-brand-subtle text-ink-brand',
};

export function DifficultyPill({ value }: { value: Difficulty }) {
    return (
        <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs/4 font-medium whitespace-nowrap ${tones[value]}`}
        >
            {difficultyLabel(value)}
        </span>
    );
}

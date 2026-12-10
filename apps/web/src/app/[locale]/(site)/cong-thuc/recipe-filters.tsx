// GET filter form for the recipe list: difficulty and dish dropdown chips, works without JavaScript
import { ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { buttonClasses } from '@/components/ui/button';
import type { Difficulty } from '@/lib/api/types';
import { DIFFICULTY_LABELS } from '@/lib/format';

export type DifficultyParam = 'easy' | 'medium' | 'hard';

export const DIFFICULTY_PARAMS: DifficultyParam[] = ['easy', 'medium', 'hard'];

type RecipeFiltersProps = {
    dishes: Array<{ name: string; slug: string }>;
    difficulty?: DifficultyParam;
    dish?: string;
};

const chipClass = (active: boolean) =>
    `w-full appearance-none rounded-full border py-2.5 pr-10 pl-[18px] text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
        active ? 'border-line-brand bg-brand-subtle' : 'border-line-input bg-surface'
    }`;

export function RecipeFilters({ dishes, difficulty, dish }: RecipeFiltersProps) {
    const hasFilters = Boolean(difficulty || dish);

    return (
        <form
            method="get"
            action="/cong-thuc"
            role="search"
            aria-label="Lọc công thức"
            className="flex flex-wrap items-end gap-2.5"
        >
            <div className="relative min-w-40 flex-1 sm:flex-none">
                <label htmlFor="loc-do-kho" className="sr-only">
                    Độ khó
                </label>
                <select
                    id="loc-do-kho"
                    name="difficulty"
                    defaultValue={difficulty ?? ''}
                    className={chipClass(Boolean(difficulty))}
                >
                    <option value="">Mọi độ khó</option>
                    {DIFFICULTY_PARAMS.map((value) => (
                        <option key={value} value={value}>
                            {DIFFICULTY_LABELS[value.toUpperCase() as Difficulty]}
                        </option>
                    ))}
                </select>
                <ChevronDown
                    aria-hidden="true"
                    size={16}
                    className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-ink"
                />
            </div>
            <div className="relative min-w-40 flex-1 sm:flex-none">
                <label htmlFor="loc-mon" className="sr-only">
                    Món
                </label>
                <select id="loc-mon" name="dish" defaultValue={dish ?? ''} className={chipClass(Boolean(dish))}>
                    <option value="">Mọi món</option>
                    {dishes.map((item) => (
                        <option key={item.slug} value={item.slug}>
                            {item.name}
                        </option>
                    ))}
                </select>
                <ChevronDown
                    aria-hidden="true"
                    size={16}
                    className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-ink"
                />
            </div>
            <button type="submit" className={buttonClasses('primary', 'md', 'py-2.5')}>
                Lọc
            </button>
            {hasFilters ? (
                <Link href="/cong-thuc" className={buttonClasses('ghost', 'md', 'px-2 py-2.5')}>
                    Xoá bộ lọc
                </Link>
            ) : null}
        </form>
    );
}

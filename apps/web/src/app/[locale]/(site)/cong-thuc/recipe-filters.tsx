// GET filter form for the recipe list: difficulty and dish dropdown chips, works without JavaScript
import { ChevronDown } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { buttonClasses } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { localizedPath } from '@/i18n/paths';
import type { Difficulty } from '@/lib/api/types';
import { difficultyLabel } from '@/lib/format';

export const LIST_PATH = '/cong-thuc';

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
    const t = useTranslations('recipes.filters');
    const locale = useLocale();
    const hasFilters = Boolean(difficulty || dish);

    return (
        <form
            method="get"
            action={localizedPath(LIST_PATH, locale)}
            role="search"
            aria-label={t('form')}
            className="flex flex-wrap items-end gap-2.5"
        >
            <div className="relative min-w-40 flex-1 sm:flex-none">
                <label htmlFor="loc-do-kho" className="sr-only">
                    {t('difficulty')}
                </label>
                <select
                    id="loc-do-kho"
                    name="difficulty"
                    defaultValue={difficulty ?? ''}
                    className={chipClass(Boolean(difficulty))}
                >
                    <option value="">{t('allDifficulties')}</option>
                    {DIFFICULTY_PARAMS.map((value) => (
                        <option key={value} value={value}>
                            {difficultyLabel(value.toUpperCase() as Difficulty, locale)}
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
                    {t('dish')}
                </label>
                <select id="loc-mon" name="dish" defaultValue={dish ?? ''} className={chipClass(Boolean(dish))}>
                    <option value="">{t('allDishes')}</option>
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
                {t('apply')}
            </button>
            {hasFilters ? (
                <Link href={LIST_PATH} className={buttonClasses('ghost', 'md', 'px-2 py-2.5')}>
                    {t('clear')}
                </Link>
            ) : null}
        </form>
    );
}

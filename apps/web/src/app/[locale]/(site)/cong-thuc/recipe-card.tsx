// Recipe card from the La Table design: image, title link and a cook time, servings and difficulty row
import { Clock, Flame, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { FoodImage } from '@/components/ui/food-image';
import { contentLang } from '@/i18n/content';
import { Link } from '@/i18n/navigation';
import type { RecipeSummary } from '@/lib/api/types';
import { difficultyLabel, formatCookTime } from '@/lib/format';

export function recipeHref(slug: string): string {
    return `/cong-thuc/${encodeURIComponent(slug)}`;
}

export function RecipeCard({ recipe, headingLevel = 'h2' }: { recipe: RecipeSummary; headingLevel?: 'h2' | 'h3' }) {
    const t = useTranslations('recipes');
    const locale = useLocale();
    const Heading = headingLevel;
    const cookTime = formatCookTime(recipe.cookMinutes, locale);

    return (
        <article className="relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-shadow focus-within:shadow-raised hover:shadow-raised">
            <FoodImage src={recipe.image} alt={recipe.title} className="h-[220px] w-full" />
            <div className="flex flex-col gap-2 px-6 py-4">
                <Heading lang={contentLang(locale)} className="text-lg/[26px] font-semibold text-ink">
                    <Link
                        href={recipeHref(recipe.slug)}
                        className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-brand"
                    >
                        {recipe.title}
                    </Link>
                </Heading>
                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-ink-secondary">
                    {cookTime ? (
                        <li className="inline-flex items-center gap-1.5">
                            <Clock aria-hidden="true" size={16} />
                            <span className="sr-only">{t('card.time')} </span>
                            {cookTime}
                        </li>
                    ) : null}
                    <li className="inline-flex items-center gap-1.5">
                        <Users aria-hidden="true" size={16} />
                        <span className="sr-only">{t('card.servings')} </span>
                        {t('facts.people', { servings: recipe.servings })}
                    </li>
                    <li className="inline-flex items-center gap-1.5">
                        <Flame aria-hidden="true" size={16} />
                        <span className="sr-only">{t('card.difficulty')} </span>
                        {difficultyLabel(recipe.difficulty, locale)}
                    </li>
                </ul>
            </div>
        </article>
    );
}

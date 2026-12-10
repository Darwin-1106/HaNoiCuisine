// Dish card from the design: image, season or best-months tag, Lora name and a link to restaurants serving it
import { ArrowRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { FoodImage } from '@/components/ui/food-image';
import { Tag } from '@/components/ui/tag';
import { contentLang } from '@/i18n/content';
import { Link } from '@/i18n/navigation';

type DishCardProps = {
    name: string;
    slug: string;
    image: string | null;
    label?: string | null;
};

export function DishCard({ name, slug, image, label }: DishCardProps) {
    const t = useTranslations('dishes.card');
    const locale = useLocale();
    const encoded = encodeURIComponent(slug);
    return (
        <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <FoodImage
                src={image}
                alt={name}
                className="h-32 w-full md:h-60"
                sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
            />
            <div className="flex flex-col items-start gap-2 p-3 md:px-6 md:py-4">
                {label ? <Tag tone="brand">{label}</Tag> : null}
                <h2 lang={contentLang(locale)} className="font-serif text-[17px]/[22px] text-ink md:text-subheading">
                    <Link
                        href={`/mon-an/${encoded}`}
                        className="rounded-sm hover:text-ink-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                        {name}
                    </Link>
                </h2>
                <Link
                    href={`/quan-an?dish=${encoded}`}
                    aria-label={t('restaurantsLabel', { name })}
                    className="hidden items-center gap-2 rounded-sm text-sm font-semibold text-ink-brand hover:text-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand md:inline-flex"
                >
                    {t('restaurants')}
                    <ArrowRight aria-hidden="true" size={16} />
                </Link>
            </div>
        </article>
    );
}

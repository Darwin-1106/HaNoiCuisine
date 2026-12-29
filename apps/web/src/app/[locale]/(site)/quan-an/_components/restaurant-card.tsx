// Restaurant card for the list: image, district tag, linked name, signature dish and price range
import { UtensilsCrossed, Wallet } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { FoodImage } from '@/components/ui/food-image';
import { Tag } from '@/components/ui/tag';
import { contentLang } from '@/i18n/content';
import { Link } from '@/i18n/navigation';
import type { RestaurantListItem } from '@/lib/api/types';
import { formatPriceRange } from '@/lib/format';

export function signatureDish(restaurant: Pick<RestaurantListItem, 'dishes'>) {
    return (restaurant.dishes.find((item) => item.signature) ?? restaurant.dishes[0])?.dish ?? null;
}

export function RestaurantCard({ restaurant }: { restaurant: RestaurantListItem }) {
    const t = useTranslations('restaurants.card');
    const locale = useLocale();
    const lang = contentLang(locale);
    const dish = signatureDish(restaurant);
    const price = formatPriceRange(restaurant.priceMin, restaurant.priceMax, locale);

    return (
        <article className="relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-shadow hover:shadow-raised has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand">
            <FoodImage
                src={restaurant.coverImage}
                alt={t('imageAlt', { name: restaurant.name })}
                className="h-[220px] w-full"
                sizes="(min-width: 1024px) 384px, (min-width: 640px) 50vw, 100vw"
            />
            <div className="flex flex-1 flex-col gap-2 px-6 py-4">
                <div>
                    <Tag tone="brand">
                        <span lang={lang}>{restaurant.district.name}</span>
                    </Tag>
                </div>
                <h2 lang={lang} className="text-lg/[26px] font-semibold text-ink">
                    <Link
                        href={`/quan-an/${encodeURIComponent(restaurant.slug)}`}
                        className="after:absolute after:inset-0 hover:text-ink-brand focus-visible:outline-none"
                    >
                        {restaurant.name}
                    </Link>
                </h2>
                {dish ? (
                    <p className="flex items-center gap-2 text-sm/[22px] text-ink-secondary">
                        <UtensilsCrossed aria-hidden="true" size={16} className="shrink-0 text-ink-brand" />
                        <span>
                            <span className="sr-only">{t('signatureDish')} </span>
                            <span lang={lang}>{dish.name}</span>
                        </span>
                    </p>
                ) : null}
                <p className="mt-auto flex items-center gap-2 text-sm font-medium text-ink-secondary">
                    <Wallet aria-hidden="true" size={16} className="shrink-0" />
                    <span>
                        <span className="sr-only">{t('price')} </span>
                        {price ?? t('noPrice')}
                    </span>
                </p>
            </div>
        </article>
    );
}

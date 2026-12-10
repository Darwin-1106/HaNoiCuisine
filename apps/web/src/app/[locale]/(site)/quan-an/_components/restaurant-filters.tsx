// Search bar and filter dropdowns for the restaurant list as one GET form that works without JavaScript
import { ChevronDown, Search } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { buttonClasses } from '@/components/ui/button';
import { localizedPath } from '@/i18n/paths';
import { formatPrice } from '@/lib/format';
import { LIST_PATH, PRICE_OPTIONS, type RestaurantListFilters } from './filters';

type Option = { value: string; label: string };

type RestaurantFiltersProps = {
    filters: RestaurantListFilters;
    districts: Array<{ name: string; slug: string }>;
    dishes: Array<{ name: string; slug: string }>;
};

function FilterSelect({
    id,
    label,
    allLabel,
    value,
    options,
}: {
    id: string;
    label: string;
    allLabel: string;
    value: string | undefined;
    options: Option[];
}) {
    const active = value !== undefined && options.some((option) => option.value === value);
    const tone = active ? 'border-line-brand bg-brand-subtle' : 'border-line-input bg-surface';

    return (
        <div className="relative shrink-0">
            <label htmlFor={id} className="sr-only">
                {label}
            </label>
            <select
                id={id}
                name={id}
                defaultValue={active ? value : ''}
                className={`cursor-pointer appearance-none rounded-full border py-2.5 pr-10 pl-[18px] text-sm font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${tone}`}
            >
                <option value="">{allLabel}</option>
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            <ChevronDown
                aria-hidden="true"
                size={16}
                className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-ink"
            />
        </div>
    );
}

export function RestaurantFilters({ filters, districts, dishes }: RestaurantFiltersProps) {
    const t = useTranslations('restaurants.filters');
    const locale = useLocale();

    return (
        <form
            method="get"
            action={localizedPath(LIST_PATH, locale)}
            role="search"
            aria-label={t('form')}
            className="flex flex-col"
        >
            <div className="flex w-full max-w-[640px] items-center gap-3 rounded-full border border-line bg-surface py-1.5 pr-1.5 pl-5 shadow-card focus-within:border-line-brand">
                <Search aria-hidden="true" size={20} className="shrink-0 text-ink-muted" />
                <label htmlFor="q" className="sr-only">
                    {t('search')}
                </label>
                <input
                    id="q"
                    name="q"
                    type="search"
                    maxLength={100}
                    defaultValue={filters.q ?? ''}
                    placeholder={t('placeholder')}
                    className="min-w-0 flex-1 bg-transparent py-2 text-base/[26px] text-ink placeholder:text-ink-muted focus:outline-none"
                />
                <button type="submit" className={buttonClasses('primary', 'md', 'shrink-0 px-5 md:px-6')}>
                    {t('submit')}
                </button>
            </div>

            <div className="-mx-6 mt-6 flex items-center gap-2 overflow-x-auto px-6 pt-1 pb-1 md:mx-0 md:mt-10 md:flex-wrap md:gap-2.5 md:overflow-visible md:px-0">
                <FilterSelect
                    id="district"
                    label={t('district')}
                    allLabel={t('allDistricts')}
                    value={filters.district}
                    options={districts.map((district) => ({ value: district.slug, label: district.name }))}
                />
                <FilterSelect
                    id="dish"
                    label={t('dish')}
                    allLabel={t('allDishes')}
                    value={filters.dish}
                    options={dishes.map((dish) => ({ value: dish.slug, label: dish.name }))}
                />
                <FilterSelect
                    id="maxPrice"
                    label={t('price')}
                    allLabel={t('allPrices')}
                    value={filters.maxPrice === undefined ? undefined : String(filters.maxPrice)}
                    options={PRICE_OPTIONS.map((value) => ({
                        value: String(value),
                        label: t('maxPrice', { price: formatPrice(value, locale) }),
                    }))}
                />
                <button type="submit" className={buttonClasses('secondary', 'sm', 'shrink-0 py-2.5')}>
                    {t('apply')}
                </button>
            </div>
        </form>
    );
}

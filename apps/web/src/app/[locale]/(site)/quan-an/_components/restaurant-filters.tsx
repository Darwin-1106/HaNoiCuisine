// Search bar and filter dropdowns for the restaurant list as one GET form that works without JavaScript
import { ChevronDown, Search } from 'lucide-react';
import { buttonClasses } from '@/components/ui/button';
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
    return (
        <form method="get" action={LIST_PATH} role="search" aria-label="Tìm và lọc quán ăn" className="flex flex-col">
            <div className="flex w-full max-w-[640px] items-center gap-3 rounded-full border border-line bg-surface py-1.5 pr-1.5 pl-5 shadow-card focus-within:border-line-brand">
                <Search aria-hidden="true" size={20} className="shrink-0 text-ink-muted" />
                <label htmlFor="q" className="sr-only">
                    Tìm quán
                </label>
                <input
                    id="q"
                    name="q"
                    type="search"
                    maxLength={100}
                    defaultValue={filters.q ?? ''}
                    placeholder="Tìm theo tên quán hoặc địa chỉ..."
                    className="min-w-0 flex-1 bg-transparent py-2 text-base/[26px] text-ink placeholder:text-ink-muted focus:outline-none"
                />
                <button type="submit" className={buttonClasses('primary', 'md', 'shrink-0 px-5 md:px-6')}>
                    Tìm kiếm
                </button>
            </div>

            <div className="-mx-6 mt-6 flex items-center gap-2 overflow-x-auto px-6 pt-1 pb-1 md:mx-0 md:mt-10 md:flex-wrap md:gap-2.5 md:overflow-visible md:px-0">
                <FilterSelect
                    id="district"
                    label="Quận"
                    allLabel="Tất cả quận"
                    value={filters.district}
                    options={districts.map((district) => ({ value: district.slug, label: district.name }))}
                />
                <FilterSelect
                    id="dish"
                    label="Món"
                    allLabel="Tất cả món"
                    value={filters.dish}
                    options={dishes.map((dish) => ({ value: dish.slug, label: dish.name }))}
                />
                <FilterSelect
                    id="maxPrice"
                    label="Mức giá"
                    allLabel="Mọi mức giá"
                    value={filters.maxPrice === undefined ? undefined : String(filters.maxPrice)}
                    options={PRICE_OPTIONS.map((option) => ({ value: String(option.value), label: option.label }))}
                />
                <button type="submit" className={buttonClasses('secondary', 'sm', 'shrink-0 py-2.5')}>
                    Lọc
                </button>
            </div>
        </form>
    );
}

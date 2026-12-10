// Restaurant list page: search, filters kept in the URL, result count, restaurant cards and pagination
import { X } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMetadata } from '@/components/seo/page-metadata';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/states';
import { getDish, listDishes, listDistricts, listRestaurants } from '@/lib/api/public';
import type { SearchParams } from '@/lib/search-params';
import { Breadcrumb } from './_components/breadcrumb';
import {
    hasFilters,
    LIST_PATH,
    listHref,
    parseFilters,
    PRICE_OPTIONS,
    toQuery,
    type RestaurantListFilters,
} from './_components/filters';
import { RestaurantCard } from './_components/restaurant-card';
import { RestaurantFilters } from './_components/restaurant-filters';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
    return pageMetadata({
        title: 'Quán ăn',
        description: 'Quán ăn ngon Hà Nội: tìm theo tên, lọc theo quận, món và mức giá.',
        path: '/quan-an',
    });
}

const PAGE_SIZE = 12;

type ActiveFilter = { key: keyof RestaurantListFilters; label: string };

function activeFilters(
    filters: RestaurantListFilters,
    districts: Array<{ name: string; slug: string }>,
    dishes: Array<{ name: string; slug: string }>,
): ActiveFilter[] {
    const active: ActiveFilter[] = [];
    if (filters.q) {
        active.push({ key: 'q', label: `“${filters.q}”` });
    }
    if (filters.district) {
        const name = districts.find((district) => district.slug === filters.district)?.name;
        active.push({ key: 'district', label: name ?? filters.district });
    }
    if (filters.dish) {
        const name = dishes.find((dish) => dish.slug === filters.dish)?.name;
        active.push({ key: 'dish', label: name ?? filters.dish });
    }
    if (filters.maxPrice !== undefined) {
        const label = PRICE_OPTIONS.find((option) => option.value === filters.maxPrice)?.label;
        active.push({ key: 'maxPrice', label: label ?? String(filters.maxPrice) });
    }
    return active;
}

async function withSelectedDish<T extends { name: string; slug: string }>(
    dishes: T[],
    selected: string | undefined,
): Promise<Array<{ name: string; slug: string }>> {
    if (!selected || dishes.some((dish) => dish.slug === selected)) {
        return dishes;
    }
    const dish = await getDish(selected).catch(() => null);
    return dish ? [...dishes, { name: dish.name, slug: dish.slug }] : dishes;
}

export default async function RestaurantsPage(props: { searchParams: Promise<SearchParams> }) {
    const { filters, page } = parseFilters(await props.searchParams);
    const [result, districts, firstDishes] = await Promise.all([
        listRestaurants({ ...filters, page, limit: PAGE_SIZE }),
        listDistricts().catch(() => []),
        listDishes({ limit: 50 })
            .then((dishPage) => dishPage.items)
            .catch(() => []),
    ]);
    const dishes = await withSelectedDish(firstDishes, filters.dish);
    const filtered = hasFilters(filters);
    const chips = activeFilters(filters, districts, dishes);

    return (
        <Container className="pb-16 md:pb-24">
            <div className="flex flex-col gap-3 pt-6 pb-5 md:pt-14 md:pb-0">
                <Breadcrumb
                    className="hidden md:block"
                    items={[{ label: 'Trang chủ', href: '/' }, { label: 'Quán ăn' }]}
                />
                <h1 className="font-serif text-heading-s text-ink md:text-heading">Quán ăn ngon Hà Nội</h1>
                <RestaurantFilters filters={filters} districts={districts} dishes={dishes} />
            </div>

            <section aria-labelledby="ket-qua" className="flex flex-col gap-4 md:mt-6 md:gap-6">
                <h2 id="ket-qua" className="sr-only">
                    Kết quả
                </h2>
                <p className="flex items-baseline gap-2">
                    <span className="text-lg/[26px] font-semibold text-ink">{result.total} quán</span>
                    {filtered ? <span className="text-sm/[22px] text-ink-muted">phù hợp bộ lọc</span> : null}
                </p>

                {chips.length > 0 ? (
                    <ul aria-label="Bộ lọc đang dùng" className="flex flex-wrap items-center gap-2">
                        {chips.map((chip) => (
                            <li key={chip.key}>
                                <Link
                                    href={listHref({ ...filters, [chip.key]: undefined })}
                                    aria-label={`Bỏ lọc ${chip.label}`}
                                    className="inline-flex items-center gap-1 rounded-full bg-brand-subtle px-3 py-1 text-xs font-medium tracking-[0.2px] text-ink-brand hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                                >
                                    {chip.label}
                                    <X aria-hidden="true" size={12} />
                                </Link>
                            </li>
                        ))}
                        <li>
                            <Link href={LIST_PATH} className={buttonClasses('ghost', 'sm', 'px-2')}>
                                Xoá bộ lọc
                            </Link>
                        </li>
                    </ul>
                ) : null}

                {result.items.length > 0 ? (
                    <ul className="grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
                        {result.items.map((restaurant) => (
                            <li key={restaurant.id} className="flex">
                                <RestaurantCard restaurant={restaurant} />
                            </li>
                        ))}
                    </ul>
                ) : result.total > 0 ? (
                    <EmptyState title="Trang này không còn quán nào">
                        <Link href={listHref(filters)} className={buttonClasses('ghost', 'sm', 'px-0')}>
                            Về trang đầu
                        </Link>
                    </EmptyState>
                ) : (
                    <EmptyState title="Không tìm thấy quán phù hợp">
                        {filtered ? (
                            <>
                                <p>Thử bỏ bớt bộ lọc hoặc tìm với từ khoá khác.</p>
                                <Link href={LIST_PATH} className={buttonClasses('ghost', 'sm', 'mt-2 px-0')}>
                                    Xoá bộ lọc
                                </Link>
                            </>
                        ) : (
                            <p>Chưa có quán nào được giới thiệu.</p>
                        )}
                    </EmptyState>
                )}

                <Pagination
                    page={page}
                    total={result.total}
                    limit={PAGE_SIZE}
                    basePath={LIST_PATH}
                    query={toQuery(filters)}
                />
            </section>
        </Container>
    );
}

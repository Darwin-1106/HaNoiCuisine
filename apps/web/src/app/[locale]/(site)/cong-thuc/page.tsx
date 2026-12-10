// Recipe list page: difficulty and dish filters, recipe cards and numbered pagination
import type { Metadata } from 'next';
import { pageMetadata } from '@/components/seo/page-metadata';
import { Container } from '@/components/ui/container';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/states';
import { listDishes, listRecipes } from '@/lib/api/public';
import { getPage, getParam, getSlug, type SearchParams } from '@/lib/search-params';
import { Breadcrumb } from './breadcrumb';
import { RecipeCard } from './recipe-card';
import { DIFFICULTY_PARAMS, RecipeFilters, type DifficultyParam } from './recipe-filters';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
    return pageMetadata({
        title: 'Công thức',
        description: 'Công thức nấu các món Hà Nội tại nhà: phở, bún chả, bánh cuốn, lọc theo độ khó và theo món.',
        path: '/cong-thuc',
    });
}

const PAGE_SIZE = 12;

function getDifficulty(params: SearchParams): DifficultyParam | undefined {
    const value = getParam(params, 'difficulty')?.toLowerCase();
    return DIFFICULTY_PARAMS.find((item) => item === value);
}

async function loadDishOptions() {
    try {
        const result = await listDishes({ limit: 50 });
        return result.items.map((dish) => ({ name: dish.name, slug: dish.slug }));
    } catch {
        return [];
    }
}

export default async function RecipesPage(props: { searchParams: Promise<SearchParams> }) {
    const params = await props.searchParams;
    const difficulty = getDifficulty(params);
    const dish = getSlug(params, 'dish');
    const page = getPage(params);

    const [result, dishes] = await Promise.all([
        listRecipes({ difficulty, dish, page, limit: PAGE_SIZE }),
        loadDishOptions(),
    ]);
    const hasFilters = Boolean(difficulty || dish);

    return (
        <Container className="pb-24">
            <header className="flex flex-col gap-3 pt-6 pb-5 md:pt-14 md:pb-10">
                <Breadcrumb
                    items={[{ label: 'Trang chủ', href: '/' }, { label: 'Công thức' }]}
                    className="hidden md:block"
                />
                <h1 className="font-serif text-heading-s text-ink md:text-heading">Công thức nấu món Hà Nội</h1>
            </header>

            <section aria-labelledby="ket-qua-cong-thuc" className="flex flex-col gap-6">
                <h2 id="ket-qua-cong-thuc" className="sr-only">
                    Danh sách công thức
                </h2>
                <RecipeFilters dishes={dishes} difficulty={difficulty} dish={dish} />
                <p className="flex items-baseline gap-2">
                    <span className="text-lg/[26px] font-semibold text-ink">{result.total} công thức</span>
                    {hasFilters ? <span className="text-sm/[22px] text-ink-muted">phù hợp bộ lọc</span> : null}
                </p>

                {result.items.length > 0 ? (
                    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
                        {result.items.map((recipe) => (
                            <li key={recipe.slug}>
                                <RecipeCard recipe={recipe} headingLevel="h3" />
                            </li>
                        ))}
                    </ul>
                ) : (
                    <EmptyState title="Chưa có công thức nào">
                        {hasFilters
                            ? 'Thử bỏ bớt bộ lọc để xem thêm công thức.'
                            : 'Công thức mới sẽ sớm được cập nhật.'}
                    </EmptyState>
                )}

                <Pagination
                    page={page}
                    total={result.total}
                    limit={PAGE_SIZE}
                    basePath="/cong-thuc"
                    query={{ difficulty, dish }}
                />
            </section>
        </Container>
    );
}

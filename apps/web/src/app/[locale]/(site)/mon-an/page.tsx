// Món ăn list: search by name, filter by season and page through the dishes of Hà Nội
import { Search } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMetadata } from '@/components/seo/page-metadata';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState } from '@/components/ui/states';
import { listDishes, listSeasons } from '@/lib/api/public';
import { getPage, getSlug, getText, type SearchParams } from '@/lib/search-params';
import { seasonLabel } from '../mon-theo-mua/season';
import { Breadcrumb } from './_components/breadcrumb';
import { DishCard } from './_components/dish-card';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
    return pageMetadata({
        title: 'Món ăn',
        description: 'Tra cứu món ăn Hà Nội theo tên và theo mùa, kèm quán bán và công thức nấu.',
        path: '/mon-an',
    });
}

const PAGE_SIZE = 12;

function filterHref(query: { q?: string; season?: string }): string {
    const params = new URLSearchParams();
    if (query.q) {
        params.set('q', query.q);
    }
    if (query.season) {
        params.set('season', query.season);
    }
    const search = params.toString();
    return search ? `/mon-an?${search}` : '/mon-an';
}

const chipBase =
    'inline-flex items-center rounded-full border px-[18px] py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

export default async function DishesPage(props: { searchParams: Promise<SearchParams> }) {
    const params = await props.searchParams;
    const q = getText(params, 'q');
    const season = getSlug(params, 'season');
    const page = getPage(params);

    const [result, seasons] = await Promise.all([
        listDishes({ q, season, page, limit: PAGE_SIZE }),
        listSeasons().catch(() => []),
    ]);
    const filtered = Boolean(q || season);

    return (
        <Container className="flex flex-col gap-6 pt-6 pb-10 md:gap-8 md:pt-14 md:pb-24">
            <header className="flex flex-col gap-3">
                <div className="hidden md:block">
                    <Breadcrumb items={[{ label: 'Trang chủ', href: '/' }, { label: 'Món ăn' }]} />
                </div>
                <h1 className="font-serif text-heading-s text-ink md:text-heading">Món ăn Hà Nội</h1>
                <form
                    action="/mon-an"
                    method="get"
                    role="search"
                    className="flex w-full max-w-[640px] items-center gap-3 rounded-full border border-line bg-surface py-1.5 pr-1.5 pl-5 shadow-card focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand"
                >
                    <Search aria-hidden="true" size={20} className="shrink-0 text-ink-muted" />
                    <label htmlFor="tim-mon" className="sr-only">
                        Tìm món ăn
                    </label>
                    <input
                        id="tim-mon"
                        name="q"
                        type="search"
                        defaultValue={q}
                        maxLength={100}
                        placeholder="Tìm theo tên món..."
                        className="min-w-0 flex-1 bg-transparent text-base/[26px] text-ink placeholder:text-ink-muted focus:outline-none"
                    />
                    {season ? <input type="hidden" name="season" value={season} /> : null}
                    <button type="submit" className={buttonClasses('primary', 'md', 'shrink-0 max-md:px-4')}>
                        Tìm kiếm
                    </button>
                </form>
            </header>

            <nav aria-label="Lọc theo mùa" className="-mx-6 overflow-x-auto px-6">
                <ul className="flex w-max gap-2">
                    <li>
                        <Link
                            href={filterHref({ q })}
                            aria-current={season ? undefined : 'page'}
                            className={`${chipBase} ${season ? 'border-line-strong bg-surface text-ink hover:bg-muted' : 'border-line-brand bg-brand-subtle text-ink'}`}
                        >
                            Tất cả mùa
                        </Link>
                    </li>
                    {seasons.map((item) => {
                        const active = item.slug === season;
                        return (
                            <li key={item.slug}>
                                <Link
                                    href={filterHref({ q, season: item.slug })}
                                    aria-current={active ? 'page' : undefined}
                                    className={`${chipBase} ${active ? 'border-line-brand bg-brand-subtle text-ink' : 'border-line-strong bg-surface text-ink hover:bg-muted'}`}
                                >
                                    {seasonLabel(item.name)}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            <section aria-label="Danh sách món" className="flex flex-col gap-6">
                <p className="flex items-baseline gap-2">
                    <span className="text-lg/[26px] font-semibold text-ink">{result.total} món</span>
                    {filtered ? <span className="text-sm/[22px] text-ink-muted">phù hợp bộ lọc</span> : null}
                </p>
                {result.items.length > 0 ? (
                    <ul className="grid grid-cols-2 gap-3.5 md:grid-cols-3 md:gap-x-6 md:gap-y-8 lg:grid-cols-4">
                        {result.items.map((dish) => (
                            <li key={dish.slug}>
                                <DishCard
                                    name={dish.name}
                                    slug={dish.slug}
                                    image={dish.image}
                                    label={
                                        dish.seasons.map((item) => seasonLabel(item.season.name)).join(' · ') || null
                                    }
                                />
                            </li>
                        ))}
                    </ul>
                ) : (
                    <EmptyState title="Không tìm thấy món phù hợp">
                        {filtered ? (
                            <Link href="/mon-an" className="font-semibold text-ink-brand underline">
                                Xoá bộ lọc
                            </Link>
                        ) : (
                            'Danh sách món đang được cập nhật.'
                        )}
                    </EmptyState>
                )}
                <Pagination
                    page={page}
                    total={result.total}
                    limit={result.limit}
                    basePath="/mon-an"
                    query={{ q, season }}
                />
            </section>
        </Container>
    );
}

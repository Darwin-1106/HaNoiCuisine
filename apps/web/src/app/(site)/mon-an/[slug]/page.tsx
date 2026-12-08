// Dish detail: description, origin story, seasons with best months, tags, restaurants serving it and recipes
import { ArrowRight, BookOpen, Clock, Flame, Leaf, MapPin, Users, Wallet } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { NOINDEX, pageMetadata } from '@/components/seo/page-metadata';
import { Container } from '@/components/ui/container';
import { FoodImage } from '@/components/ui/food-image';
import { Tag } from '@/components/ui/tag';
import { getDish } from '@/lib/api/public';
import { DIFFICULTY_LABELS, formatBestMonths, formatCookTime, formatPriceRange } from '@/lib/format';
import { seasonLabel } from '../../mon-theo-mua/season';
import { Breadcrumb } from '../_components/breadcrumb';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

async function loadDish(slug: string) {
    return SLUG_PATTERN.test(slug) ? getDish(slug) : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
    const { slug } = await props.params;
    const dish = await loadDish(slug);
    if (!dish) {
        return { title: 'Không tìm thấy món ăn', robots: NOINDEX };
    }
    return pageMetadata({
        title: dish.name,
        description: dish.description ?? `${dish.name}: quán bán, mùa ngon nhất và công thức nấu.`,
        path: `/mon-an/${encodeURIComponent(dish.slug)}`,
        image: dish.image,
    });
}

const cardLink =
    'flex h-full flex-col gap-2 rounded-2xl border border-line bg-surface p-4 shadow-card transition-colors hover:border-line-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand md:px-6';

const metaItem = 'inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary';

export default async function DishDetailPage(props: Props) {
    const { slug } = await props.params;
    const dish = await loadDish(slug);
    if (!dish) {
        notFound();
    }

    return (
        <Container className="flex flex-col gap-8 pt-6 pb-16 md:gap-12 md:pt-8 md:pb-24">
            <Breadcrumb
                items={[{ label: 'Trang chủ', href: '/' }, { label: 'Món ăn', href: '/mon-an' }, { label: dish.name }]}
            />

            <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-12">
                <FoodImage
                    src={dish.image}
                    alt={dish.name}
                    priority
                    sizes="(min-width: 768px) 440px, 100vw"
                    className="h-56 w-full shrink-0 rounded-3xl md:h-80 md:w-[440px]"
                />
                <div className="flex flex-col gap-4 md:gap-5">
                    <h1 className="font-serif text-heading-s text-ink md:text-heading">{dish.name}</h1>
                    {dish.description ? (
                        <p className="text-base/[26px] text-ink-secondary md:text-lg/[30px]">{dish.description}</p>
                    ) : null}
                    {dish.seasons.length > 0 ? (
                        <ul aria-label="Mùa ngon nhất" className="flex flex-wrap gap-2">
                            {dish.seasons.map((item) => {
                                const months = formatBestMonths(item.bestMonths);
                                return (
                                    <li key={item.season.slug}>
                                        <Link
                                            href={`/mon-theo-mua?mua=${encodeURIComponent(item.season.slug)}`}
                                            className="inline-flex items-center gap-2 rounded-2xl bg-accent-subtle px-4 py-2.5 text-sm font-semibold text-ink-brand hover:bg-brand-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                                        >
                                            <Leaf aria-hidden="true" size={18} />
                                            {seasonLabel(item.season.name)}
                                            {months ? ` · ${months}` : null}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : null}
                    {dish.tags.length > 0 ? (
                        <ul aria-label="Thẻ" className="flex flex-wrap gap-2">
                            {dish.tags.map((item) => (
                                <li key={item.tag.slug}>
                                    <Tag>{item.tag.name}</Tag>
                                </li>
                            ))}
                        </ul>
                    ) : null}
                </div>
            </div>

            {dish.originStory ? (
                <section aria-labelledby="cau-chuyen" className="flex max-w-3xl flex-col gap-3">
                    <h2 id="cau-chuyen" className="font-serif text-title text-ink md:text-subheading">
                        Câu chuyện món ăn
                    </h2>
                    <p className="text-base/[26px] whitespace-pre-line text-ink-secondary">{dish.originStory}</p>
                </section>
            ) : null}

            <section aria-labelledby="quan-ban" className="flex flex-col gap-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 id="quan-ban" className="font-serif text-title text-ink md:text-subheading">
                        Quán bán món này
                    </h2>
                    {dish.restaurants.length > 0 ? (
                        <Link
                            href={`/quan-an?dish=${encodeURIComponent(dish.slug)}`}
                            className="inline-flex items-center gap-2 rounded-sm text-sm font-semibold text-ink-brand hover:text-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                            Tìm trong danh sách quán
                            <ArrowRight aria-hidden="true" size={16} />
                        </Link>
                    ) : null}
                </div>
                {dish.restaurants.length > 0 ? (
                    <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {dish.restaurants.map(({ restaurant, signature }) => {
                            const price = formatPriceRange(restaurant.priceMin, restaurant.priceMax);
                            return (
                                <li key={restaurant.slug}>
                                    <Link href={`/quan-an/${encodeURIComponent(restaurant.slug)}`} className={cardLink}>
                                        <span className="flex flex-wrap items-center gap-2">
                                            <Tag tone="brand">{restaurant.district.name}</Tag>
                                            {signature ? <Tag tone="success">Món ký tên</Tag> : null}
                                        </span>
                                        <span className="text-lg/[26px] font-semibold text-ink">{restaurant.name}</span>
                                        <span className="flex flex-wrap gap-x-4 gap-y-1">
                                            <span className={metaItem}>
                                                <MapPin aria-hidden="true" size={16} />
                                                {restaurant.address}
                                            </span>
                                            {price ? (
                                                <span className={metaItem}>
                                                    <Wallet aria-hidden="true" size={16} />
                                                    {price}
                                                </span>
                                            ) : null}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <p className="text-sm/[22px] text-ink-muted">Chưa có quán nào bán món này trong danh sách.</p>
                )}
            </section>

            {dish.recipes.length > 0 ? (
                <section aria-labelledby="cong-thuc" className="flex flex-col gap-4">
                    <h2 id="cong-thuc" className="font-serif text-title text-ink md:text-subheading">
                        Công thức nấu
                    </h2>
                    <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {dish.recipes.map((recipe) => {
                            const cookTime = formatCookTime(recipe.cookMinutes);
                            return (
                                <li key={recipe.slug}>
                                    <Link href={`/cong-thuc/${encodeURIComponent(recipe.slug)}`} className={cardLink}>
                                        <span className="inline-flex items-center gap-2 text-lg/[26px] font-semibold text-ink">
                                            <BookOpen
                                                aria-hidden="true"
                                                size={20}
                                                className="shrink-0 text-ink-brand"
                                            />
                                            {recipe.title}
                                        </span>
                                        <span className="flex flex-wrap gap-x-4 gap-y-1">
                                            {cookTime ? (
                                                <span className={metaItem}>
                                                    <Clock aria-hidden="true" size={16} />
                                                    {cookTime}
                                                </span>
                                            ) : null}
                                            <span className={metaItem}>
                                                <Users aria-hidden="true" size={16} />
                                                {recipe.servings} người
                                            </span>
                                            <span className={metaItem}>
                                                <Flame aria-hidden="true" size={16} />
                                                {DIFFICULTY_LABELS[recipe.difficulty]}
                                            </span>
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ) : null}
        </Container>
    );
}

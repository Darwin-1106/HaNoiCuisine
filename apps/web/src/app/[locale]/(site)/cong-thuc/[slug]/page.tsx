// Recipe detail page: hero with cook facts, ingredient checklist with steps, and other recipes
import { ArrowRight, Clock, Flame, Users } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { JsonLd } from '@/components/seo/json-ld';
import { NOINDEX, pageMetadata } from '@/components/seo/page-metadata';
import { recipeJsonLd } from '@/components/seo/structured-data';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { FoodImage } from '@/components/ui/food-image';
import { getRecipe, listRecipes } from '@/lib/api/public';
import type { RecipeSummary } from '@/lib/api/types';
import { DIFFICULTY_LABELS, formatCookTime } from '@/lib/format';
import { getSlug } from '@/lib/search-params';
import { absoluteUrl } from '@/lib/site-url';
import { Breadcrumb } from '../breadcrumb';
import { RecipeCard } from '../recipe-card';
import { STEPS_ANCHOR } from './recipe-anchors';
import { RecipeGuide } from './recipe-guide';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

async function loadRecipe(params: Props['params']) {
    const slug = getSlug(await params, 'slug');
    return slug ? getRecipe(slug) : null;
}

async function loadOtherRecipes(currentSlug: string): Promise<RecipeSummary[]> {
    try {
        const result = await listRecipes({ limit: 4 });
        return result.items.filter((item) => item.slug !== currentSlug).slice(0, 3);
    } catch {
        return [];
    }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const recipe = await loadRecipe(params);
    if (!recipe) {
        return { title: 'Không tìm thấy công thức', robots: NOINDEX };
    }
    return pageMetadata({
        title: recipe.title,
        description: `${recipe.title}: nguyên liệu và các bước nấu ${recipe.dish.name} tại nhà cho ${recipe.servings} người.`,
        path: recipePath(recipe.slug),
        type: 'article',
        image: recipe.image,
    });
}

function recipePath(slug: string): string {
    return `/cong-thuc/${encodeURIComponent(slug)}`;
}

function Fact({ icon, label, value, compact }: { icon: ReactNode; label: string; value: string; compact?: boolean }) {
    if (compact) {
        return (
            <div className="flex flex-col gap-0.5 rounded-xl border border-line bg-surface px-3 py-2.5">
                <dt className="inline-flex items-center gap-1 text-xs font-medium tracking-[0.2px] text-ink-muted">
                    {icon}
                    {label}
                </dt>
                <dd className="text-sm font-semibold text-ink">{value}</dd>
            </div>
        );
    }
    return (
        <div className="flex items-center gap-3 px-6 py-4">
            <span className="text-ink-brand">{icon}</span>
            <div className="flex flex-col">
                <dt className="text-xs font-medium tracking-[0.2px] text-ink-muted">{label}</dt>
                <dd className="text-lg/[26px] font-semibold text-ink">{value}</dd>
            </div>
        </div>
    );
}

export default async function RecipeDetailPage({ params }: Props) {
    const recipe = await loadRecipe(params);
    if (!recipe) {
        notFound();
    }
    const others = await loadOtherRecipes(recipe.slug);

    const facts = [
        { key: 'time', label: 'Thời gian', value: formatCookTime(recipe.cookMinutes), Icon: Clock },
        { key: 'servings', label: 'Khẩu phần', value: `${recipe.servings} người`, Icon: Users },
        { key: 'difficulty', label: 'Độ khó', value: DIFFICULTY_LABELS[recipe.difficulty], Icon: Flame },
    ].filter((fact): fact is typeof fact & { value: string } => fact.value !== null);

    return (
        <>
            <JsonLd data={recipeJsonLd(recipe, absoluteUrl(recipePath(recipe.slug)))} />
            <section className="md:pt-12 md:pb-14">
                <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 md:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:items-center lg:gap-14">
                    <FoodImage
                        src={recipe.image}
                        alt={recipe.title}
                        priority
                        sizes="(min-width: 1024px) 520px, 100vw"
                        className="h-[250px] w-full md:h-[360px] md:rounded-3xl lg:order-2 lg:h-[420px]"
                    />
                    <div className="flex flex-col gap-3.5 px-5 md:gap-5 md:px-0">
                        <Breadcrumb
                            className="hidden md:block"
                            items={[
                                { label: 'Trang chủ', href: '/' },
                                { label: 'Công thức', href: '/cong-thuc' },
                                { label: recipe.dish.name },
                            ]}
                        />
                        <p>
                            <Link
                                href={`/mon-an/${encodeURIComponent(recipe.dish.slug)}`}
                                aria-label={`Món: ${recipe.dish.name}`}
                                className="inline-flex items-center rounded-full bg-brand-subtle px-3 py-1 text-xs font-medium text-ink-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            >
                                {recipe.dish.name}
                            </Link>
                        </p>
                        <h1 className="font-serif text-heading-s text-ink md:text-heading">{recipe.title}</h1>

                        <dl className="grid grid-cols-3 gap-2 md:hidden">
                            {facts.map(({ key, label, value, Icon }) => (
                                <Fact
                                    key={key}
                                    compact
                                    label={label}
                                    value={value}
                                    icon={<Icon aria-hidden="true" size={14} />}
                                />
                            ))}
                        </dl>
                        <dl className="hidden w-fit divide-x divide-line rounded-2xl border border-line bg-surface md:flex">
                            {facts.map(({ key, label, value, Icon }) => (
                                <Fact
                                    key={key}
                                    label={label}
                                    value={value}
                                    icon={<Icon aria-hidden="true" size={24} />}
                                />
                            ))}
                        </dl>

                        <div className="flex gap-3">
                            <a
                                href={`#${STEPS_ANCHOR}`}
                                className={buttonClasses('primary', 'lg', 'flex-1 md:flex-none')}
                            >
                                Bắt đầu nấu
                                <ArrowRight aria-hidden="true" size={20} />
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            <section
                id={STEPS_ANCHOR}
                aria-label="Nguyên liệu và cách làm"
                className="scroll-mt-20 bg-surface py-6 md:py-14 md:pb-20"
            >
                <div className="mx-auto w-full max-w-7xl px-5 md:px-6">
                    <RecipeGuide ingredients={recipe.ingredients} steps={recipe.steps} servings={recipe.servings} />
                </div>
            </section>

            {others.length > 0 ? (
                <section aria-labelledby="cong-thuc-khac" className="hidden pt-16 pb-24 md:block">
                    <Container className="flex flex-col gap-6">
                        <h2 id="cong-thuc-khac" className="font-serif text-heading text-ink">
                            Công thức khác
                        </h2>
                        <ul className="grid grid-cols-2 gap-6 lg:grid-cols-3">
                            {others.map((item) => (
                                <li key={item.slug}>
                                    <RecipeCard recipe={item} headingLevel="h3" />
                                </li>
                            ))}
                        </ul>
                    </Container>
                </section>
            ) : null}
        </>
    );
}

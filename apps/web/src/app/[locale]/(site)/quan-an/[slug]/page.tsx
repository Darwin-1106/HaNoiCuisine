// Restaurant detail page: cover, facts, signature dishes, rating, reviews and the signed-in review and favorite controls
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { JsonLd } from '@/components/seo/json-ld';
import { NOINDEX, pageMetadata } from '@/components/seo/page-metadata';
import { restaurantJsonLd } from '@/components/seo/structured-data';
import { Container } from '@/components/ui/container';
import { FoodImage } from '@/components/ui/food-image';
import { RatingSummary } from '@/components/ui/rating-stars';
import { Tag } from '@/components/ui/tag';
import { contentLang } from '@/i18n/content';
import { resolveLocale } from '@/i18n/locale';
import { Link } from '@/i18n/navigation';
import { localizedPath } from '@/i18n/paths';
import { averageRating, formatScore } from '@/lib/format';
import { absoluteUrl } from '@/lib/site-url';
import { Breadcrumb } from '../_components/breadcrumb';
import { loadRestaurant } from './load';
import { RestaurantInfo } from './restaurant-info';
import { FavoriteSlot, ReviewActionsSlot } from './review-actions-slot';
import { ReviewList } from './review-list';
import { loadViewer } from './viewer';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata(props: PageProps): Promise<Metadata> {
    const locale = await resolveLocale(props.params);
    const t = await getTranslations({ locale, namespace: 'restaurantDetail.meta' });
    const restaurant = await loadRestaurant((await props.params).slug);
    if (!restaurant) {
        return { title: t('notFound'), robots: NOINDEX };
    }
    const where = t('where', { address: restaurant.address, district: restaurant.district.name });
    return pageMetadata({
        title: restaurant.name,
        description: (restaurant.description
            ? `${restaurant.description} ${where}`
            : t('fallbackDescription', { name: restaurant.name, where })
        ).slice(0, 160),
        path: restaurantPath(restaurant.slug),
        locale,
        image: restaurant.coverImage,
    });
}

function restaurantPath(slug: string): string {
    return `/quan-an/${encodeURIComponent(slug)}`;
}

export default async function RestaurantPage(props: PageProps) {
    const locale = await resolveLocale(props.params);
    const slug = (await props.params).slug;
    const [restaurant, viewer] = await Promise.all([loadRestaurant(slug), loadViewer(slug)]);
    if (!restaurant) {
        notFound();
    }
    const average = averageRating(restaurant.reviews.map((review) => review.rating));
    const count = restaurant.reviews.length;
    const [t, tLayout] = await Promise.all([getTranslations('restaurantDetail'), getTranslations('layout')]);
    const dishes = [...restaurant.dishes].sort(
        (a, b) => Number(b.signature) - Number(a.signature) || a.dish.name.localeCompare(b.dish.name, 'vi'),
    );

    return (
        <Container className="flex flex-col gap-5 pb-16 md:gap-8 md:pt-8 md:pb-24">
            <JsonLd
                data={restaurantJsonLd(
                    restaurant,
                    absoluteUrl(localizedPath(restaurantPath(restaurant.slug), locale)),
                    locale,
                )}
            />
            <Breadcrumb
                className="hidden md:block"
                items={[
                    { label: tLayout('nav.home'), href: '/' },
                    { label: tLayout('nav.restaurants'), href: '/quan-an' },
                    { label: restaurant.name },
                ]}
            />
            <FoodImage
                src={restaurant.coverImage}
                alt={t('coverAlt', { name: restaurant.name })}
                className="-mx-6 h-[280px] md:mx-0 md:h-[440px] md:rounded-3xl"
                sizes="(min-width: 1280px) 1232px, 100vw"
                priority
            />

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_392px] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-6">
                <div className="flex flex-col gap-4 md:gap-6 lg:col-start-1 lg:row-start-1">
                    <div className="flex flex-wrap gap-2">
                        <Tag tone="brand">{restaurant.district.name}</Tag>
                    </div>
                    <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-6">
                        <h1 lang={contentLang(locale)} className="font-serif text-heading-s text-ink md:text-heading">
                            {restaurant.name}
                        </h1>
                        <div className="shrink-0">
                            <RatingSummary average={average} count={count} />
                        </div>
                    </div>
                    {restaurant.description ? (
                        <p lang={contentLang(locale)} className="text-base/[26px] text-ink-secondary md:text-lg/[30px]">
                            {restaurant.description}
                        </p>
                    ) : null}
                </div>

                <aside
                    aria-label={t('infoLabel')}
                    className="lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start"
                >
                    <RestaurantInfo restaurant={restaurant} />
                    <FavoriteSlot slug={restaurant.slug} viewer={viewer} />
                </aside>

                <div className="flex flex-col gap-6 lg:col-start-1 lg:row-start-2">
                    {dishes.length > 0 ? (
                        <section
                            aria-labelledby="mon-dac-trung"
                            className="flex flex-col gap-4 border-t border-line pt-6"
                        >
                            <h2 id="mon-dac-trung" className="font-serif text-title text-ink md:text-subheading">
                                {t('dishes.title')}
                            </h2>
                            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                {dishes.map(({ dish, signature }) => (
                                    <li key={dish.id}>
                                        <Link
                                            href={`/mon-an/${encodeURIComponent(dish.slug)}`}
                                            className="flex h-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-line-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                                        >
                                            <span aria-hidden="true" className="shrink-0">
                                                <FoodImage
                                                    src={dish.image}
                                                    alt={dish.name}
                                                    className="size-14 rounded-xl"
                                                    sizes="56px"
                                                />
                                            </span>
                                            <span className="flex min-w-0 flex-col items-start gap-1">
                                                <span className="text-sm font-semibold text-ink">{dish.name}</span>
                                                {signature ? <Tag tone="brand">{t('dishes.signature')}</Tag> : null}
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ) : null}

                    <section aria-labelledby="danh-gia" className="flex flex-col border-t border-line pt-6">
                        <div className="flex flex-col gap-1">
                            <h2 id="danh-gia" className="font-serif text-title text-ink md:text-subheading">
                                {t('reviews.title')}
                            </h2>
                            <p className="text-sm/[22px] text-ink-muted">
                                {average !== null
                                    ? t('reviews.summary', { count, average: formatScore(average, locale) })
                                    : t('reviews.none')}
                            </p>
                        </div>
                        <ReviewActionsSlot slug={restaurant.slug} viewer={viewer} />
                        <ReviewList reviews={restaurant.reviews} />
                    </section>
                </div>
            </div>
        </Container>
    );
}

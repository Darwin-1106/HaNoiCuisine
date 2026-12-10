// Home page: rotating table of the first twelve dishes, the dish picker and the Khám phá Hà Nội folding fan
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { pageMetadata } from '@/components/seo/page-metadata';
import { ExploreFan } from '@/components/home/explore-fan';
import { HomeDishes } from '@/components/home/home-dishes';
import { pickInitialIndex, toHomeDish, type HomeDish } from '@/components/home/home-data';
import { Container } from '@/components/ui/container';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { resolveLocale, type LocaleParams } from '@/i18n/locale';
import { listDishes } from '@/lib/api/public';
import './home.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
    const locale = await resolveLocale(params);
    const t = await getTranslations({ locale, namespace: 'home.meta' });
    return pageMetadata({ title: t('title'), description: t('description'), path: '/', locale });
}

const HOME_DISH_LIMIT = 12;

async function loadDishes(): Promise<HomeDish[] | null> {
    try {
        const result = await listDishes({ limit: HOME_DISH_LIMIT });
        return result.items.slice(0, HOME_DISH_LIMIT).map(toHomeDish);
    } catch {
        return null;
    }
}

export default async function HomePage({ params }: { params: LocaleParams }) {
    await resolveLocale(params);
    const t = await getTranslations('home');
    const dishes = await loadDishes();

    return (
        <>
            {dishes && dishes.length > 0 ? (
                <HomeDishes dishes={dishes} initialIndex={pickInitialIndex(dishes, new Date())} />
            ) : (
                <Container className="flex flex-col gap-8 py-12 lg:py-16">
                    <h1 className="text-center font-serif text-display-s text-ink lg:text-display">{t('title')}</h1>
                    {dishes ? (
                        <EmptyState title={t('empty.title')}>{t('empty.message')}</EmptyState>
                    ) : (
                        <ErrorState>{t('error')}</ErrorState>
                    )}
                </Container>
            )}
            <ExploreFan />
        </>
    );
}

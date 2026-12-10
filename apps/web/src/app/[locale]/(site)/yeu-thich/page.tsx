// Saved restaurants of the signed-in reader, paginated, with a remove button on each card
import type { Metadata } from 'next';
import { redirect, unstable_rethrow } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { signInHref } from '@/components/layout/nav-items';
import { pageMetadata } from '@/components/seo/page-metadata';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { resolveLocale, type LocaleParams } from '@/i18n/locale';
import { Link } from '@/i18n/navigation';
import { localizedPath } from '@/i18n/paths';
import { apiGetAsUser } from '@/lib/api/server';
import type { FavoriteItem, Page } from '@/lib/api/types';
import { getCurrentUser } from '@/lib/auth';
import { getPage, type SearchParams } from '@/lib/search-params';
import { FavoriteList } from './favorite-list';

export const dynamic = 'force-dynamic';

const FAVORITES_LIMIT = 12;
const FAVORITES_PATH = '/yeu-thich';

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
    const locale = await resolveLocale(params);
    const t = await getTranslations({ locale, namespace: 'favorites.meta' });
    return {
        ...pageMetadata({ title: t('title'), description: t('description'), path: FAVORITES_PATH, locale }),
        robots: { index: false, follow: false },
    };
}

type PageProps = { params: LocaleParams; searchParams: Promise<SearchParams> };

type Loaded = { status: 'ok'; data: Page<FavoriteItem> } | { status: 'signed-out' } | { status: 'error' };

async function loadFavorites(page: number): Promise<Loaded> {
    try {
        if (!(await getCurrentUser())) {
            return { status: 'signed-out' };
        }
        const data = await apiGetAsUser<Page<FavoriteItem>>('/favorites', { page, limit: FAVORITES_LIMIT });
        return data ? { status: 'ok', data } : { status: 'signed-out' };
    } catch (error) {
        unstable_rethrow(error);
        return { status: 'error' };
    }
}

export default async function FavoritesPage(props: PageProps) {
    const locale = await resolveLocale(props.params);
    const page = getPage(await props.searchParams);
    const loaded = await loadFavorites(page);
    if (loaded.status === 'signed-out') {
        redirect(localizedPath(signInHref(FAVORITES_PATH, locale), locale));
    }
    const t = await getTranslations('favorites.page');

    return (
        <Container className="pb-16 md:pb-24">
            <PageHeader
                eyebrow={t('eyebrow')}
                title={t('title')}
                lead={
                    loaded.status === 'ok' && loaded.data.total > 0
                        ? t('count', { count: loaded.data.total })
                        : undefined
                }
            />
            {loaded.status === 'error' ? (
                <ErrorState />
            ) : loaded.data.total === 0 ? (
                <EmptyState title={t('emptyTitle')}>
                    <p>{t('emptyHint')}</p>
                    <Link href="/quan-an" className={buttonClasses('primary', 'md', 'mt-6')}>
                        {t('explore')}
                    </Link>
                </EmptyState>
            ) : loaded.data.items.length === 0 ? (
                <EmptyState title={t('pastEnd')}>
                    <Link href={FAVORITES_PATH} className={buttonClasses('secondary', 'md', 'mt-6')}>
                        {t('firstPage')}
                    </Link>
                </EmptyState>
            ) : (
                <>
                    <FavoriteList items={loaded.data.items} />
                    <Pagination
                        page={loaded.data.page}
                        total={loaded.data.total}
                        limit={loaded.data.limit}
                        basePath={FAVORITES_PATH}
                    />
                </>
            )}
        </Container>
    );
}

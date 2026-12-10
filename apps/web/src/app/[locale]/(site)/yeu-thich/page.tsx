// Saved restaurants of the signed-in reader, paginated, with a remove button on each card
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect, unstable_rethrow } from 'next/navigation';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { apiGetAsUser } from '@/lib/api/server';
import type { FavoriteItem, Page } from '@/lib/api/types';
import { getCurrentUser } from '@/lib/auth';
import { getPage, type SearchParams } from '@/lib/search-params';
import { FavoriteList } from './favorite-list';

export const dynamic = 'force-dynamic';

const FAVORITES_LIMIT = 12;
const SIGN_IN = '/dang-nhap?next=%2Fyeu-thich';

export const metadata: Metadata = {
    title: 'Quán yêu thích',
    description: 'Những quán ăn bạn đã lưu trên HaNoiCuisine.',
    robots: { index: false, follow: false },
};

type PageProps = { searchParams: Promise<SearchParams> };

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
    const page = getPage(await props.searchParams);
    const loaded = await loadFavorites(page);
    if (loaded.status === 'signed-out') {
        redirect(SIGN_IN);
    }

    return (
        <Container className="pb-16 md:pb-24">
            <PageHeader
                eyebrow="Tài khoản"
                title="Quán yêu thích"
                lead={loaded.status === 'ok' && loaded.data.total > 0 ? `${loaded.data.total} quán đã lưu` : undefined}
            />
            {loaded.status === 'error' ? (
                <ErrorState />
            ) : loaded.data.total === 0 ? (
                <EmptyState title="Bạn chưa lưu quán nào">
                    <p>Bấm “Lưu quán” trên trang một quán để thêm vào đây.</p>
                    <Link href="/quan-an" className={buttonClasses('primary', 'md', 'mt-6')}>
                        Khám phá quán ăn
                    </Link>
                </EmptyState>
            ) : loaded.data.items.length === 0 ? (
                <EmptyState title="Trang này không có quán nào">
                    <Link href="/yeu-thich" className={buttonClasses('secondary', 'md', 'mt-6')}>
                        Về trang đầu
                    </Link>
                </EmptyState>
            ) : (
                <>
                    <FavoriteList items={loaded.data.items} />
                    <Pagination
                        page={loaded.data.page}
                        total={loaded.data.total}
                        limit={loaded.data.limit}
                        basePath="/yeu-thich"
                    />
                </>
            )}
        </Container>
    );
}

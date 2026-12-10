// Admin edit-itinerary page: loads the itinerary and stop options, 404 for unknown ids, sign-in when the session expired
import { DeleteEntityButton } from '@/components/admin/delete-entity-button';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { adminButton } from '@/components/admin/button';
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { getAdminItinerary, orSignIn, parseAdminId } from '@/lib/api/admin';
import { getParam, type SearchParams } from '@/lib/search-params';
import { ItineraryForm } from '../itinerary-form';
import { draftFromDetail, ensureOptions } from '../itinerary-model';
import { loadStopOptions } from '../load-options';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Sửa lộ trình', 'Sửa thông tin và điểm dừng của lộ trình.');

type Props = { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> };

export default async function AdminEditItineraryPage({ params, searchParams }: Props) {
    const id = parseAdminId((await params).id);
    if (id === null) {
        notFound();
    }
    const path = `/admin/lo-trinh/${id}`;
    const [itinerary, options] = await Promise.all([getAdminItinerary(id), loadStopOptions()]);
    const found = orSignIn(itinerary, path);
    const choices = orSignIn(options, path);
    const created = getParam(await searchParams, 'da-tao') === '1';

    return (
        <>
            <AdminPageHeader title={found.title} description={`Sửa lộ trình · /lo-trinh/${found.slug}`}>
                <Link
                    href={`/lo-trinh/${encodeURIComponent(found.slug)}`}
                    target="_blank"
                    rel="noopener"
                    className={adminButton('ghost')}
                >
                    Xem trang công khai
                    <span className="sr-only"> (mở tab mới)</span>
                </Link>
                <DeleteEntityButton
                    apiPath={`/admin/itineraries/${found.id}`}
                    listHref="/admin/lo-trinh"
                    label="Xoá lộ trình"
                    title="Xoá lộ trình này?"
                >
                    <strong className="font-semibold text-ink">{found.title}</strong> cùng các điểm dừng sẽ bị xoá vĩnh
                    viễn. Không thể hoàn tác.
                </DeleteEntityButton>
            </AdminPageHeader>
            <ItineraryForm
                key={found.id}
                mode="edit"
                itineraryId={found.id}
                initial={draftFromDetail(found)}
                restaurants={ensureOptions(
                    choices.restaurants,
                    found.stops.map((stop) => stop.restaurant),
                )}
                dishes={ensureOptions(
                    choices.dishes,
                    found.stops.map((stop) => stop.dish),
                )}
                created={created}
            />
        </>
    );
}

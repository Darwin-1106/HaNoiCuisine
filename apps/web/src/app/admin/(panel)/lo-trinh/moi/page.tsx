// Admin create-itinerary page: empty form with every restaurant and dish available for the stops
import { AdminPageHeader } from '@/components/admin/layout-blocks';
import { adminMetadata } from '@/components/admin/metadata';
import { orSignIn } from '@/lib/api/admin';
import { ItineraryForm } from '../itinerary-form';
import { emptyDraft } from '../itinerary-model';
import { loadStopOptions } from '../load-options';

export const dynamic = 'force-dynamic';

export const metadata = adminMetadata('Tạo lộ trình', 'Tạo lộ trình ăn uống mới.');

export default async function AdminNewItineraryPage() {
    const options = orSignIn(await loadStopOptions(), '/admin/lo-trinh/moi');

    return (
        <>
            <AdminPageHeader title="Tạo lộ trình" description="Lộ trình hiện ngay trên trang công khai sau khi tạo." />
            <ItineraryForm
                mode="create"
                initial={emptyDraft()}
                restaurants={options.restaurants}
                dishes={options.dishes}
            />
        </>
    );
}

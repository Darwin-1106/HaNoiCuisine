// Admin 404 for notFound() under /admin: the Vietnamese message in its own main, without next-intl
import Link from 'next/link';
import { NOT_FOUND_HOME_CLASSES, NotFoundView } from '@/components/ui/not-found-content';
import vi from '@/i18n/messages/vi/common.json';

export default function AdminNotFound() {
    const { home, ...labels } = vi.notFound;

    return (
        <main id="noi-dung" className="flex-1">
            <NotFoundView
                labels={labels}
                homeLink={
                    <Link href="/" className={NOT_FOUND_HOME_CLASSES}>
                        {home}
                    </Link>
                }
            />
        </main>
    );
}

// Public site layout: skip link, header with the signed-in reader, main content over the landmark pattern, then the footer
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { readCurrentUser } from '@/components/layout/current-user';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { PatternBackground } from '@/components/ui/pattern-background';

export default async function SiteLayout({ children }: Readonly<{ children: ReactNode }>) {
    const [current, t] = await Promise.all([readCurrentUser(), getTranslations('layout')]);
    const user = current ? { name: current.name, role: current.role } : null;

    return (
        <>
            <a
                href="#noi-dung"
                className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-30 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:text-sm"
            >
                {t('skipLink')}
            </a>
            <div className="relative isolate flex flex-1 flex-col">
                <PatternBackground />
                <SiteHeader user={user} />
                <main id="noi-dung" className="flex-1">
                    {children}
                </main>
            </div>
            <SiteFooter />
        </>
    );
}

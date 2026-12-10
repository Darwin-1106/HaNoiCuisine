// 404 for URLs no route matches (admin paths included): a full document in the request locale with its own main
import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { BODY_CLASSES, fontVariables } from '@/app/fonts';
import { NotFoundContent } from '@/components/ui/not-found-content';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('seo.notFound');
    return { title: `${t('title')} | HaNoiCuisine` };
}

export default async function GlobalNotFound() {
    const locale = await getLocale();

    return (
        <html lang={locale} className={fontVariables}>
            <body className={BODY_CLASSES}>
                <NextIntlClientProvider>
                    <main id="noi-dung" className="flex-1">
                        <NotFoundContent />
                    </main>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}

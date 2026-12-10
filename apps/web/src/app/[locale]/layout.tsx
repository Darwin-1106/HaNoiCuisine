// Public root layout per locale: document language, fonts, site metadata and the client message provider
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { BODY_CLASSES, fontVariables } from '@/app/fonts';
import { routing } from '@/i18n/routing';
import '../globals.css';

type LocaleLayoutProps = Readonly<{ children: ReactNode; params: Promise<{ locale: string }> }>;

export async function generateMetadata({ params }: Pick<LocaleLayoutProps, 'params'>): Promise<Metadata> {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) {
        return {};
    }
    const t = await getTranslations({ locale, namespace: 'seo.site' });
    return {
        title: { default: t('title'), template: '%s | HaNoiCuisine' },
        description: t('description'),
    };
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) {
        notFound();
    }
    setRequestLocale(locale);

    return (
        <html lang={locale} className={fontVariables}>
            <body className={BODY_CLASSES}>
                <NextIntlClientProvider>{children}</NextIntlClientProvider>
            </body>
        </html>
    );
}

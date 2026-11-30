// Root layout: Vietnamese document shell, self-hosted fonts, header, footer and site-wide metadata
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Be_Vietnam_Pro, Lora } from 'next/font/google';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import './globals.css';

const beVietnamPro = Be_Vietnam_Pro({
    subsets: ['vietnamese'],
    weight: ['400', '500', '600'],
    variable: '--font-be-vietnam-pro',
    display: 'swap',
});

const lora = Lora({
    subsets: ['vietnamese'],
    variable: '--font-lora',
    display: 'swap',
});

export const metadata: Metadata = {
    title: {
        default: 'HaNoiCuisine – Ẩm thực Hà Nội',
        template: '%s | HaNoiCuisine',
    },
    description: 'Quán ngon, món theo mùa, công thức và lộ trình ăn uống một ngày ở Hà Nội.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <html lang="vi" className={`${beVietnamPro.variable} ${lora.variable}`}>
            <body className="flex min-h-screen flex-col bg-page font-sans text-ink antialiased">
                <a
                    href="#noi-dung"
                    className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-30 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:text-sm"
                >
                    Bỏ qua đến nội dung
                </a>
                <SiteHeader />
                <main id="noi-dung" className="flex-1">
                    {children}
                </main>
                <SiteFooter />
            </body>
        </html>
    );
}

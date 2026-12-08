// Root layout: Vietnamese document shell, self-hosted fonts and site-wide metadata
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Be_Vietnam_Pro, Lora } from 'next/font/google';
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
            <body className="flex min-h-screen flex-col bg-page font-sans text-ink antialiased">{children}</body>
        </html>
    );
}

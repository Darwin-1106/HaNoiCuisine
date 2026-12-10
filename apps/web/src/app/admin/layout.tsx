// Admin root layout: Vietnamese document with the shared fonts, no public header or footer, nothing indexed
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { BODY_CLASSES, fontVariables } from '@/app/fonts';
import { ADMIN_ROBOTS } from '@/components/admin/metadata';
import '../globals.css';

export const metadata: Metadata = {
    title: { default: 'Quản trị', template: '%s | HaNoiCuisine' },
    description: 'Quán ngon, món theo mùa, công thức và lộ trình ăn uống một ngày ở Hà Nội.',
    robots: ADMIN_ROBOTS,
};

export default function AdminRootLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <html lang="vi" className={fontVariables}>
            <body className={BODY_CLASSES}>{children}</body>
        </html>
    );
}

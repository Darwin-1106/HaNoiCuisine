// Admin root layout: no public header or footer, and nothing under /admin is indexed
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ADMIN_ROBOTS } from '@/components/admin/metadata';

export const metadata: Metadata = {
    title: { default: 'Quản trị', template: '%s | HaNoiCuisine' },
    robots: ADMIN_ROBOTS,
};

export default function AdminRootLayout({ children }: Readonly<{ children: ReactNode }>) {
    return <>{children}</>;
}

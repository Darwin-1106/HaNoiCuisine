// Metadata helper for admin pages: "<title> – Quản trị" and never indexed by search engines
import type { Metadata } from 'next';

export const ADMIN_ROBOTS: Metadata['robots'] = { index: false, follow: false };

export function adminMetadata(title: string, description?: string): Metadata {
    return { title: `${title} – Quản trị`, description, robots: ADMIN_ROBOTS };
}

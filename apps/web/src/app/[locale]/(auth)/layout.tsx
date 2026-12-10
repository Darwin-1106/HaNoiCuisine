// Auth layout: sign-in and sign-up pages without the site header or footer, over the full landmark pattern
import type { ReactNode } from 'react';
import { PatternBackground } from '@/components/ui/pattern-background';

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <div className="relative isolate flex min-h-screen flex-1 flex-col">
            <PatternBackground />
            <main id="noi-dung" className="flex flex-1 flex-col">
                {children}
            </main>
        </div>
    );
}

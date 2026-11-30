// Site header: logo, main navigation and a menu button that toggles the navigation on small screens
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { navItems, signInItem } from './nav-items';

function isActive(pathname: string, href: string): boolean {
    return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const navRef = useRef<HTMLElement>(null);

    useEffect(() => {
        if (!open) {
            return;
        }
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                const focusWasInMenu = navRef.current?.contains(document.activeElement) ?? false;
                setOpen(false);
                if (focusWasInMenu) {
                    buttonRef.current?.focus();
                }
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open]);

    const close = () => setOpen(false);

    return (
        <header className="relative z-20 bg-transparent">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-5">
                <Link href="/" className="font-serif text-title text-ink" onClick={close}>
                    HaNoiCuisine
                </Link>
                <button
                    ref={buttonRef}
                    type="button"
                    className="rounded-full border border-line-strong px-4 py-1.5 text-sm font-medium text-ink md:hidden"
                    aria-expanded={open}
                    aria-controls="site-nav"
                    onClick={() => setOpen((value) => !value)}
                >
                    {open ? 'Đóng' : 'Menu'}
                </button>
                <nav
                    ref={navRef}
                    id="site-nav"
                    aria-label="Điều hướng chính"
                    className={`${open ? 'block' : 'hidden'} absolute inset-x-0 top-full border-b border-line bg-surface px-6 py-4 md:static md:block md:border-0 md:bg-transparent md:p-0`}
                >
                    <ul className="flex flex-col gap-3 text-sm font-medium md:flex-row md:items-center md:gap-6">
                        {navItems.map((item) => (
                            <li key={item.href}>
                                <Link
                                    href={item.href}
                                    aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                                    className="text-ink-secondary transition-colors hover:text-ink aria-[current=page]:text-ink-brand"
                                    onClick={close}
                                >
                                    {item.label}
                                </Link>
                            </li>
                        ))}
                        <li>
                            <Link
                                href={signInItem.href}
                                aria-current={isActive(pathname, signInItem.href) ? 'page' : undefined}
                                className="inline-block rounded-full border border-line-brand px-4 py-1.5 text-ink-brand transition-colors hover:bg-brand-subtle"
                                onClick={close}
                            >
                                {signInItem.label}
                            </Link>
                        </li>
                    </ul>
                </nav>
            </div>
        </header>
    );
}

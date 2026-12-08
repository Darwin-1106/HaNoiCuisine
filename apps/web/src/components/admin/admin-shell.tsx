// Admin shell: dark sidebar navigation (drawer under md), top bar with breadcrumb and signed-in admin, main content area
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PatternBackground } from '@/components/ui/pattern-background';
import { Avatar } from './data-table';
import { AdminIcon } from './icons';
import { LogoutButton } from './logout-button';
import { AdminLogo } from './logo';
import { adminBreadcrumb, adminNavItems, isNavItemActive } from './nav-items';

export function AdminShell({ userName, children }: { userName: string; children: ReactNode }) {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const sidebarRef = useRef<HTMLDivElement>(null);
    const crumbs = adminBreadcrumb(pathname);

    useEffect(() => {
        if (!open) {
            return;
        }
        sidebarRef.current?.querySelector<HTMLElement>('a, button')?.focus();
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
                menuButtonRef.current?.focus();
                return;
            }
            const sidebar = sidebarRef.current;
            if (event.key !== 'Tab' || !sidebar) {
                return;
            }
            const items = Array.from(sidebar.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));
            const first = items[0];
            const last = items[items.length - 1];
            const active = document.activeElement;
            if (event.shiftKey && (active === first || !sidebar.contains(active))) {
                event.preventDefault();
                last?.focus();
            } else if (!event.shiftKey && (active === last || !sidebar.contains(active))) {
                event.preventDefault();
                first?.focus();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open]);

    const close = () => setOpen(false);

    return (
        <div className="flex w-full flex-1">
            <a
                href="#quan-tri-noi-dung"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:text-sm"
            >
                Bỏ qua đến nội dung
            </a>
            {open ? (
                <div aria-hidden="true" className="fixed inset-0 z-30 bg-[#2b1c14]/55 md:hidden" onClick={close} />
            ) : null}
            <div
                ref={sidebarRef}
                id="admin-sidebar"
                role={open ? 'dialog' : undefined}
                aria-modal={open ? true : undefined}
                aria-label={open ? 'Menu quản trị' : undefined}
                className={`${open ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-40 w-[260px] shrink-0 flex-col gap-1 overflow-y-auto bg-inverse px-4 py-6 md:sticky md:top-0 md:flex md:h-screen`}
            >
                <div className="flex items-start justify-between gap-2">
                    <Link
                        href="/admin"
                        onClick={close}
                        className="rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-inverse"
                    >
                        <AdminLogo />
                    </Link>
                    <button
                        type="button"
                        onClick={() => {
                            close();
                            menuButtonRef.current?.focus();
                        }}
                        className="inline-flex size-9 items-center justify-center rounded-[10px] text-ink-inverse-muted hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-ink-inverse md:hidden"
                    >
                        <AdminIcon name="close" />
                        <span className="sr-only">Đóng menu</span>
                    </button>
                </div>
                <p className="mt-2 mb-4 text-eyebrow font-medium text-ink-inverse-muted uppercase">Quản trị</p>
                <nav aria-label="Quản trị">
                    <ul className="flex flex-col gap-1">
                        {adminNavItems.map((item) => {
                            const active = isNavItemActive(pathname, item.href);
                            return (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        onClick={close}
                                        aria-current={active ? 'page' : undefined}
                                        className="flex items-center gap-3 rounded-[10px] px-3.5 py-[11px] text-sm/5 font-medium text-ink-inverse-muted transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-ink-inverse aria-[current=page]:bg-brand aria-[current=page]:font-semibold aria-[current=page]:text-ink-inverse"
                                    >
                                        <AdminIcon name={item.icon} />
                                        {item.label}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
                <Link
                    href="/"
                    className="mt-auto flex items-center gap-3 rounded-[10px] px-3.5 py-[11px] pt-6 text-sm/5 font-medium text-ink-inverse-muted hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-ink-inverse"
                >
                    <AdminIcon name="arrow-right" />
                    Xem trang công khai
                </Link>
            </div>
            <div className="relative isolate flex min-w-0 flex-1 flex-col">
                <PatternBackground opacity="opacity-35" />
                <header className="flex min-h-[81px] items-center justify-between gap-4 border-b border-line bg-surface px-4 py-3 md:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            ref={menuButtonRef}
                            type="button"
                            aria-expanded={open}
                            aria-controls="admin-sidebar"
                            onClick={() => setOpen((value) => !value)}
                            className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-line-strong text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand md:hidden"
                        >
                            <AdminIcon name="menu" />
                            <span className="sr-only">Mở menu quản trị</span>
                        </button>
                        <nav aria-label="Vị trí trang" className="min-w-0">
                            <ol className="flex flex-wrap items-center gap-x-1.5 text-xs/4 font-medium text-ink-muted">
                                {crumbs.map((crumb, index) => (
                                    <li
                                        key={`${crumb}-${index}`}
                                        aria-current={index === crumbs.length - 1 ? 'page' : undefined}
                                        className="flex items-center gap-1.5 aria-[current=page]:font-serif aria-[current=page]:text-title aria-[current=page]:font-normal aria-[current=page]:text-ink"
                                    >
                                        {index > 0 ? <span aria-hidden="true">/</span> : null}
                                        {crumb}
                                    </li>
                                ))}
                            </ol>
                        </nav>
                    </div>
                    <div className="flex items-center gap-3 md:gap-4">
                        <div className="hidden items-center gap-2.5 sm:flex">
                            <Avatar name={userName} />
                            <div className="flex flex-col">
                                <span className="text-sm/5 font-semibold text-ink">{userName}</span>
                                <span className="text-xs/4 font-medium text-ink-muted">Quản trị viên</span>
                            </div>
                        </div>
                        <LogoutButton />
                    </div>
                </header>
                <main
                    id="quan-tri-noi-dung"
                    tabIndex={-1}
                    className="flex flex-1 flex-col gap-6 px-4 pt-7 pb-12 focus:outline-none md:px-8"
                >
                    {children}
                </main>
            </div>
        </div>
    );
}

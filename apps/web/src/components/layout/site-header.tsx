// Site header: logo, section nav with active marker, search, sign-in or account menu, and the menu drawer button
'use client';

import { Menu, Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { Logo } from './logo';
import { MenuDrawer } from './menu-drawer';
import { isActive, navItems, searchItem, signInHref, type HeaderUser } from './nav-items';
import { UserMenu } from './user-menu';

const iconButton =
    'flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

export function SiteHeader({ user = null }: { user?: HeaderUser | null }) {
    const pathname = usePathname() ?? '/';
    const isHome = pathname === '/';
    const [open, setOpen] = useState(false);
    const [openedAt, setOpenedAt] = useState(pathname);
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const drawerId = useId();

    if (open && openedAt !== pathname) {
        setOpen(false);
    }

    useEffect(() => {
        if (!open) {
            return;
        }
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
                menuButtonRef.current?.focus();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open]);

    const closeDrawer = (returnFocus: boolean) => {
        setOpen(false);
        if (returnFocus) {
            menuButtonRef.current?.focus();
        }
    };

    return (
        <header className="relative z-20">
            <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-6 px-4 py-3 sm:px-6 md:py-[18px]">
                <Logo size={isHome ? 'strong' : 'editorial'} />
                {isHome ? null : (
                    <nav aria-label="Điều hướng chính" className="hidden xl:block">
                        <ul className="flex items-center gap-8">
                            {navItems.map((item) => (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                                        className="group flex flex-col items-center gap-1.5 rounded-sm text-sm font-medium whitespace-nowrap text-ink-secondary transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand aria-[current=page]:font-semibold aria-[current=page]:text-ink-brand"
                                    >
                                        {item.label}
                                        <span
                                            aria-hidden="true"
                                            className="h-0.5 w-5 rounded-[1px] bg-transparent group-aria-[current=page]:bg-brand"
                                        />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                )}
                <div className="flex items-center gap-2 md:gap-3">
                    <Link
                        href={searchItem.href}
                        aria-label={searchItem.label}
                        aria-current={isActive(pathname, searchItem.href) ? 'page' : undefined}
                        className={iconButton}
                    >
                        <Search aria-hidden="true" className="size-5" />
                    </Link>
                    <div className="hidden md:block">
                        {user ? (
                            <UserMenu user={user} />
                        ) : (
                            <Link href={signInHref(pathname)} className={buttonClasses('secondary', 'md')}>
                                Đăng nhập
                            </Link>
                        )}
                    </div>
                    <button
                        ref={menuButtonRef}
                        type="button"
                        aria-label="Mở menu"
                        aria-haspopup="dialog"
                        aria-expanded={open}
                        aria-controls={open ? drawerId : undefined}
                        onClick={() => {
                            setOpenedAt(pathname);
                            setOpen(true);
                        }}
                        className={`${iconButton} ${isHome ? '' : 'xl:hidden'}`}
                    >
                        <Menu aria-hidden="true" className="size-5" />
                    </button>
                </div>
            </div>
            {open ? <MenuDrawer id={drawerId} pathname={pathname} user={user} onClose={closeDrawer} /> : null}
        </header>
    );
}

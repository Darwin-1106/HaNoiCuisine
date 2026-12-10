// Account menu button for a signed-in reader: favorites, admin for admins and sign-out, with menu keyboard support
'use client';

import { ChevronDown } from 'lucide-react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { adminItem, favoritesItem, type HeaderUser } from './nav-items';
import { useLogout } from './use-logout';

function menuItems(menu: HTMLElement | null): HTMLElement[] {
    return Array.from(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
}

const itemClasses =
    'flex w-full items-center rounded-[10px] px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-muted focus-visible:bg-muted focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60';

export function UserMenu({ user }: { user: HeaderUser }) {
    const t = useTranslations('layout');
    const [open, setOpen] = useState(false);
    const menuId = useId();
    const buttonRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const { logout, pending, error } = useLogout();

    useEffect(() => {
        if (!open) {
            return;
        }
        menuItems(menuRef.current)[0]?.focus();
        const onPointerDown = (event: PointerEvent) => {
            const target = event.target as Node;
            if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) {
                setOpen(false);
            }
        };
        document.addEventListener('pointerdown', onPointerDown);
        return () => document.removeEventListener('pointerdown', onPointerDown);
    }, [open]);

    const closeAndFocus = () => {
        setOpen(false);
        buttonRef.current?.focus();
    };

    const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const list = menuItems(menuRef.current);
        const index = list.indexOf(document.activeElement as HTMLElement);
        if (event.key === 'Escape') {
            event.preventDefault();
            closeAndFocus();
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            list[(index + 1) % list.length]?.focus();
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            list[(index - 1 + list.length) % list.length]?.focus();
        } else if (event.key === 'Home') {
            event.preventDefault();
            list[0]?.focus();
        } else if (event.key === 'End') {
            event.preventDefault();
            list[list.length - 1]?.focus();
        } else if (event.key === 'Tab') {
            setOpen(false);
        }
    };

    const onButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
        }
    };

    const onLogout = async () => {
        const done = await logout();
        if (done) {
            setOpen(false);
        }
    };

    return (
        <div className="relative">
            <button
                ref={buttonRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                onClick={() => setOpen((value) => !value)}
                onKeyDown={onButtonKeyDown}
                aria-label={t('account.button', { name: user.name })}
                className={buttonClasses('secondary', 'md', 'max-w-56')}
            >
                <span className="truncate">{user.name}</span>
                <ChevronDown aria-hidden="true" className={`size-4 shrink-0 ${open ? 'rotate-180' : ''}`} />
            </button>
            {open ? (
                <div
                    ref={menuRef}
                    id={menuId}
                    role="menu"
                    aria-label={t('account.menu')}
                    onKeyDown={onMenuKeyDown}
                    className="absolute top-full right-0 z-30 mt-2 flex w-56 flex-col gap-1 rounded-2xl border border-line bg-surface p-2 shadow-popover"
                >
                    <Link
                        role="menuitem"
                        tabIndex={-1}
                        href={favoritesItem.href}
                        className={itemClasses}
                        onClick={() => setOpen(false)}
                    >
                        {t(`nav.${favoritesItem.key}`)}
                    </Link>
                    {user.role === 'ADMIN' ? (
                        <NextLink
                            role="menuitem"
                            tabIndex={-1}
                            href={adminItem.href}
                            className={itemClasses}
                            onClick={() => setOpen(false)}
                        >
                            {t(`nav.${adminItem.key}`)}
                        </NextLink>
                    ) : null}
                    <div aria-hidden="true" className="my-1 h-px bg-line" />
                    <button
                        role="menuitem"
                        tabIndex={-1}
                        type="button"
                        className={itemClasses}
                        disabled={pending}
                        onClick={onLogout}
                    >
                        {pending ? t('account.signingOut') : t('account.signOut')}
                    </button>
                    {error ? (
                        <p role="alert" className="px-3 pb-1 text-sm/[22px] text-ink-brand">
                            {error}
                        </p>
                    ) : null}
                </div>
            ) : null}
        </div>
    );
}

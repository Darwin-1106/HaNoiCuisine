// Menu drawer from the right (full screen on phones): sections, search, language and account links, with a focus trap
'use client';

import { X } from 'lucide-react';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { buttonClasses } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { LanguageSwitcher } from './language-switcher';
import { Logo } from './logo';
import {
    adminItem,
    favoritesItem,
    isActive,
    navItems,
    searchItem,
    signInHref,
    signInItem,
    type HeaderUser,
} from './nav-items';
import { useLogout } from './use-logout';

type MenuDrawerProps = {
    id: string;
    pathname: string;
    user: HeaderUser | null;
    onClose: (returnFocus: boolean) => void;
};

const FOCUSABLE = 'a[href], button:not([disabled])';

export function MenuDrawer({ id, pathname, user, onClose }: MenuDrawerProps) {
    const t = useTranslations('layout');
    const locale = useLocale();
    const panelRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const { logout, pending, error } = useLogout();
    const links = [...navItems, searchItem];

    useEffect(() => {
        closeRef.current?.focus();
        const { overflow } = document.body.style;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = overflow;
        };
    }, []);

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key !== 'Tab') {
            return;
        }
        const focusable = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
            (element) => element.checkVisibility?.() ?? true,
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
        }
    };

    const onLogout = async () => {
        if (await logout()) {
            onClose(false);
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-50" onKeyDown={onKeyDown}>
            <div
                aria-hidden="true"
                data-testid="menu-overlay"
                className="absolute inset-0 bg-inverse/40"
                onClick={() => onClose(true)}
            />
            <div
                ref={panelRef}
                id={id}
                role="dialog"
                aria-modal="true"
                aria-label={t('drawer.label')}
                className="absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto bg-page px-6 pt-5 pb-8 shadow-[-12px_0_40px_rgb(31_26_20/0.2)] transition-transform duration-300 ease-out motion-reduce:transition-none starting:translate-x-full sm:w-[380px] sm:px-10 sm:pt-7 sm:pb-10"
            >
                <div className="flex items-center justify-between sm:justify-end">
                    <div className="sm:hidden">
                        <Logo onClick={() => onClose(false)} />
                    </div>
                    <button
                        ref={closeRef}
                        type="button"
                        aria-label={t('drawer.close')}
                        onClick={() => onClose(true)}
                        className="flex size-10 items-center justify-center rounded-full border border-line-strong bg-surface text-ink transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                        <X aria-hidden="true" className="size-5" />
                    </button>
                </div>
                <nav aria-label={t('drawer.nav')} className="mt-8">
                    <ul>
                        {links.map((item, index) => (
                            <li key={item.href} className="border-b border-line">
                                <Link
                                    href={item.href}
                                    aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                                    onClick={() => onClose(false)}
                                    className="flex items-baseline gap-3.5 py-3.5 font-serif text-caption text-ink transition-colors hover:text-ink-brand focus-visible:outline-2 focus-visible:outline-brand aria-[current=page]:text-ink-brand"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="font-sans text-eyebrow font-medium text-ink-brand sm:hidden"
                                    >
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    {t(`nav.${item.key}`)}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
                <LanguageSwitcher className="mt-6" onNavigate={() => onClose(false)} />
                <div className="mt-auto flex flex-col gap-3 pt-8">
                    {user ? (
                        <>
                            <p className="text-sm font-medium text-ink-secondary">
                                {t.rich('drawer.greeting', {
                                    name: user.name,
                                    strong: (chunks) => <span className="font-semibold text-ink">{chunks}</span>,
                                })}
                            </p>
                            <Link
                                href={favoritesItem.href}
                                aria-current={isActive(pathname, favoritesItem.href) ? 'page' : undefined}
                                onClick={() => onClose(false)}
                                className={buttonClasses('secondary', 'lg', 'w-full')}
                            >
                                {t(`nav.${favoritesItem.key}`)}
                            </Link>
                            {user.role === 'ADMIN' ? (
                                <NextLink
                                    href={adminItem.href}
                                    onClick={() => onClose(false)}
                                    className={buttonClasses('secondary', 'lg', 'w-full')}
                                >
                                    {t(`nav.${adminItem.key}`)}
                                </NextLink>
                            ) : null}
                            <button
                                type="button"
                                disabled={pending}
                                onClick={onLogout}
                                className={buttonClasses('ghost', 'md', 'w-full')}
                            >
                                {pending ? t('account.signingOut') : t('account.signOut')}
                            </button>
                            {error ? (
                                <p role="alert" className="text-center text-sm/[22px] text-ink-brand">
                                    {error}
                                </p>
                            ) : null}
                        </>
                    ) : (
                        <Link
                            href={signInHref(pathname, locale)}
                            onClick={() => onClose(false)}
                            className={buttonClasses('primary', 'lg', 'w-full')}
                        >
                            {t(`nav.${signInItem.key}`)}
                        </Link>
                    )}
                </div>
            </div>
        </div>,
        document.body,
    );
}

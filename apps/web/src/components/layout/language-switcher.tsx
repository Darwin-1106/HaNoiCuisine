// Language switcher: links to the same page and query in each locale, current one marked, ?next= optionally moved along
'use client';

import NextLink from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations, type Locale } from 'next-intl';
import { Suspense } from 'react';
import { getPathname, usePathname } from '@/i18n/navigation';
import { localizedPath, stripLocalePrefix } from '@/i18n/paths';
import { routing } from '@/i18n/routing';
import { safeNextPath } from '@/lib/safe-path';

const LOCALE_NAMES: Record<Locale, string> = { vi: 'Tiếng Việt', en: 'English' };

type LanguageSwitcherProps = {
    className?: string;
    onNavigate?: () => void;
    localizeNext?: boolean;
};

const linkClasses =
    'rounded-full px-2.5 py-1 text-sm font-medium text-ink-secondary transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-[current=true]:bg-brand-subtle aria-[current=true]:font-semibold aria-[current=true]:text-ink-brand';

export function searchForLocale(search: string, target: Locale, localizeNext: boolean): string {
    if (!localizeNext || !search) {
        return search;
    }
    const params = new URLSearchParams(search);
    const next = params.get('next');
    if (next === null || safeNextPath(next, '') !== next) {
        return search;
    }
    params.set('next', localizedPath(stripLocalePrefix(next), target));
    return `?${params.toString()}`;
}

function SwitcherLinks({
    search,
    className = '',
    onNavigate,
    localizeNext = false,
}: LanguageSwitcherProps & { search: string }) {
    const t = useTranslations('layout.language');
    const locale = useLocale();
    const pathname = usePathname() ?? '/';

    return (
        <nav aria-label={t('label')} className={className}>
            <ul className="flex items-center gap-1">
                {routing.locales.map((target) => (
                    <li key={target}>
                        <NextLink
                            href={`${getPathname({ href: pathname, locale: target })}${searchForLocale(search, target, localizeNext)}`}
                            lang={target}
                            hrefLang={target}
                            aria-current={target === locale ? 'true' : undefined}
                            onClick={onNavigate}
                            className={linkClasses}
                        >
                            {LOCALE_NAMES[target]}
                        </NextLink>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

function SwitcherWithQuery(props: LanguageSwitcherProps) {
    const query = useSearchParams()?.toString() ?? '';
    return <SwitcherLinks {...props} search={query ? `?${query}` : ''} />;
}

export function LanguageSwitcher(props: LanguageSwitcherProps) {
    return (
        <Suspense fallback={<SwitcherLinks {...props} search="" />}>
            <SwitcherWithQuery {...props} />
        </Suspense>
    );
}

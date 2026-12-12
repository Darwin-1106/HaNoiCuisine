// Sign-in link whose ?next= keeps the current page and its query, falling back to the path alone while the query loads
'use client';

import { useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { Suspense, type ComponentProps } from 'react';
import { Link } from '@/i18n/navigation';
import { signInHref } from './nav-items';

type SignInLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & { pathname: string };

function LinkWithQuery({ pathname, ...props }: SignInLinkProps) {
    const locale = useLocale();
    const query = useSearchParams()?.toString() ?? '';
    return <Link {...props} href={signInHref(pathname, locale, query)} />;
}

export function SignInLink({ pathname, ...props }: SignInLinkProps) {
    const locale = useLocale();
    return (
        <Suspense fallback={<Link {...props} href={signInHref(pathname, locale)} />}>
            <LinkWithQuery {...props} pathname={pathname} />
        </Suspense>
    );
}

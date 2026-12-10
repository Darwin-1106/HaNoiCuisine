// Sign-up page: redirects readers who are already signed in, otherwise shows the sign-up form in the page locale
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { readCurrentUser } from '@/components/layout/current-user';
import { pageMetadata } from '@/components/seo/page-metadata';
import { resolveLocale, type LocaleParams } from '@/i18n/locale';
import type { SearchParams } from '@/lib/search-params';
import { AuthShell } from '../_components/auth-shell';
import { RegisterForm } from '../_components/register-form';
import { authNextPath, homePath } from '../_lib/next-path';

export const dynamic = 'force-dynamic';

const REGISTER_PATH = '/dang-ky';

type PageProps = { params: LocaleParams; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
    const locale = await resolveLocale(params);
    const t = await getTranslations({ locale, namespace: 'auth.register.meta' });
    return pageMetadata({
        title: t('title'),
        description: t('description'),
        path: REGISTER_PATH,
        locale,
        noindex: true,
    });
}

export default async function RegisterPage({ params, searchParams }: PageProps) {
    const locale = await resolveLocale(params);
    const t = await getTranslations('auth.register');
    const next = authNextPath((await searchParams).next, homePath(locale));
    if (await readCurrentUser()) {
        redirect(next);
    }
    return (
        <AuthShell title={t('title')} intro={t('intro')} quote={t('quote')} shortQuote={t('shortQuote')}>
            <RegisterForm next={next} />
        </AuthShell>
    );
}

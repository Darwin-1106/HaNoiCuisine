// Shared 404 message and home link: an untranslated view plus the localized content for the public pages
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import { buttonClasses } from './button';
import { Container } from './container';

export type NotFoundLabels = { eyebrow: string; title: string; message: string };

export const NOT_FOUND_HOME_CLASSES = buttonClasses('primary', 'md', 'mt-4');

export function NotFoundView({ labels, homeLink }: { labels: NotFoundLabels; homeLink: ReactNode }) {
    return (
        <Container className="flex flex-col items-start gap-4 py-24 md:py-32">
            <p className="text-eyebrow font-medium text-ink-brand uppercase">{labels.eyebrow}</p>
            <h1 className="font-serif text-heading-s text-ink md:text-heading">{labels.title}</h1>
            <p className="text-ink-secondary">{labels.message}</p>
            {homeLink}
        </Container>
    );
}

export function NotFoundContent() {
    const t = useTranslations('common.notFound');

    return (
        <NotFoundView
            labels={{ eyebrow: t('eyebrow'), title: t('title'), message: t('message') }}
            homeLink={
                <Link href="/" className={NOT_FOUND_HOME_CLASSES}>
                    {t('home')}
                </Link>
            }
        />
    );
}

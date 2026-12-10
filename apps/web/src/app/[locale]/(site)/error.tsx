// Error boundary for pages: shows a calm message and a retry button without exposing error details
'use client';

import { useTranslations } from 'next-intl';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { ErrorState } from '@/components/ui/states';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    const t = useTranslations('common.errorPage');

    return (
        <Container className="py-24">
            <ErrorState>
                <p>{t('message')}</p>
                <button type="button" onClick={reset} className={buttonClasses('secondary', 'sm', 'mt-6')}>
                    {t('retry')}
                </button>
            </ErrorState>
        </Container>
    );
}

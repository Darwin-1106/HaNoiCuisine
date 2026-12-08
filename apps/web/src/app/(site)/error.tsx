// Error boundary for pages: shows a calm message and a retry button without exposing error details
'use client';

import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { ErrorState } from '@/components/ui/states';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return (
        <Container className="py-24">
            <ErrorState>
                <p>Máy chủ đang bận hoặc tạm thời không truy cập được.</p>
                <button type="button" onClick={reset} className={buttonClasses('secondary', 'sm', 'mt-6')}>
                    Thử lại
                </button>
            </ErrorState>
        </Container>
    );
}

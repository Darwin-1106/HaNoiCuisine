// Testing Library render inside NextIntlClientProvider with the real messages, failing on any missing or broken message
import { render, type RenderOptions, type RenderResult } from '@testing-library/react';
import { NextIntlClientProvider, type IntlError, type Locale } from 'next-intl';
import type { ReactElement, ReactNode } from 'react';
import { TIME_ZONE } from '@/lib/format';
import { testMessages } from './messages';

export type IntlRenderOptions = Omit<RenderOptions, 'wrapper'> & { locale?: Locale };

export function throwIntlError(error: IntlError): never {
    throw error;
}

export function IntlProvider({ locale = 'vi', children }: { locale?: Locale; children: ReactNode }) {
    return (
        <NextIntlClientProvider
            locale={locale}
            messages={testMessages[locale]}
            timeZone={TIME_ZONE}
            onError={throwIntlError}
        >
            {children}
        </NextIntlClientProvider>
    );
}

export function renderWithIntl(ui: ReactElement, { locale = 'vi', ...options }: IntlRenderOptions = {}): RenderResult {
    return render(ui, {
        ...options,
        wrapper: ({ children }) => <IntlProvider locale={locale}>{children}</IntlProvider>,
    });
}

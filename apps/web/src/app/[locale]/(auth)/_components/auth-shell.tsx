// Auth page frame: dark visual panel with the logo and a quote, beside (or above on phones) the form card and language links
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { Logo } from '@/components/layout/logo';

type AuthShellProps = {
    title: string;
    intro: string;
    quote: string;
    shortQuote: string;
    children: ReactNode;
};

export function AuthShell({ title, intro, quote, shortQuote, children }: AuthShellProps) {
    const t = useTranslations('auth.shell');
    return (
        <div className="flex flex-1 flex-col lg:min-h-screen lg:flex-row">
            <section
                aria-label={t('intro')}
                className="relative isolate flex h-60 shrink-0 flex-col justify-end overflow-hidden bg-brand-hover px-5 pb-12 lg:h-auto lg:w-[44%] lg:px-14 lg:pb-16"
            >
                <div
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 bg-[url(/images/hoa-tiet-di-tich.webp)] bg-size-[752px] bg-repeat opacity-30 mix-blend-multiply"
                />
                <div
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 bg-linear-to-b from-[#1f120a]/0 to-[#1f120a]/85"
                />
                <div className="flex flex-col gap-2 lg:gap-4">
                    <Logo tone="inverse" />
                    <p className="font-serif text-title text-ink-inverse lg:hidden">{shortQuote}</p>
                    <p className="hidden max-w-[528px] font-serif text-subheading text-ink-inverse lg:block">{quote}</p>
                </div>
            </section>
            <div className="flex flex-1 items-start justify-center px-5 pb-12 lg:items-center lg:px-10 lg:py-16">
                <div className="-mt-7 flex w-full max-w-[440px] flex-col gap-5 rounded-3xl border border-line bg-surface px-5 pt-6 pb-5 shadow-raised lg:mt-0 lg:p-10">
                    <div className="flex flex-col gap-2">
                        <h1 className="font-serif text-heading-s text-ink lg:text-heading">{title}</h1>
                        <p className="text-base/[26px] text-ink-secondary">{intro}</p>
                    </div>
                    {children}
                    <p className="text-center text-xs font-medium tracking-[0.2px] text-ink-muted">{t('cookieNote')}</p>
                    <LanguageSwitcher localizeNext className="flex justify-center" />
                </div>
            </div>
        </div>
    );
}

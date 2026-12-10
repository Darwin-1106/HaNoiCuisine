// Site footer: dark band with the inverse logo, a thin divider and the copyright line
import { useTranslations } from 'next-intl';
import { Logo } from './logo';

export function SiteFooter() {
    const t = useTranslations('layout.footer');

    return (
        <footer className="bg-inverse">
            <div className="mx-auto flex w-full max-w-7xl flex-col items-start gap-8 px-4 pt-10 pb-8 sm:px-6 md:gap-12 md:pb-7">
                <Logo tone="inverse" size="strong" />
                <hr className="w-full border-0 border-t border-white/12" />
                <p className="text-xs font-medium tracking-[0.2px] text-ink-inverse-muted">{t('copyright')}</p>
            </div>
        </footer>
    );
}

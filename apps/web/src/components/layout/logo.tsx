// Site logo: bronze H mark and the HàNội Cuisine wordmark linking to the home page of the current locale
import { Link } from '@/i18n/navigation';

type LogoProps = {
    tone?: 'default' | 'inverse';
    size?: 'strong' | 'editorial';
    onClick?: () => void;
};

export function Logo({ tone = 'default', size = 'editorial', onClick }: LogoProps) {
    const type = size === 'strong' ? 'text-2xl/8 font-semibold' : 'text-subheading';
    return (
        <Link
            href="/"
            onClick={onClick}
            className={`inline-flex shrink-0 items-center gap-2.5 rounded-[10px] font-serif focus-visible:outline-2 focus-visible:outline-offset-4 ${type} ${tone === 'inverse' ? 'text-ink-inverse focus-visible:outline-ink-inverse' : 'text-ink focus-visible:outline-brand'}`}
        >
            <span
                aria-hidden="true"
                className="flex size-9 items-center justify-center rounded-[10px] bg-brand leading-none text-ink-inverse"
            >
                H
            </span>
            <span className="whitespace-nowrap">HàNội Cuisine</span>
        </Link>
    );
}

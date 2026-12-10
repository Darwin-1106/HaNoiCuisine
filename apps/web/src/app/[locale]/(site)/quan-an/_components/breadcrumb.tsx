// Breadcrumb trail for the restaurant and dish pages: linked crumbs separated by slashes, the last one marked as current
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export type Crumb = { label: string; href?: string };

export function Breadcrumb({ items, className = '' }: { items: Crumb[]; className?: string }) {
    const t = useTranslations('common');

    return (
        <nav
            aria-label={t('breadcrumb')}
            className={`text-xs font-medium tracking-[0.2px] text-ink-muted ${className}`.trim()}
        >
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {items.map((item, index) => (
                    <li key={`${index}-${item.label}`} className="flex items-center gap-2">
                        {index > 0 ? <span aria-hidden="true">/</span> : null}
                        {item.href ? (
                            <Link
                                href={item.href}
                                className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            >
                                {item.label}
                            </Link>
                        ) : (
                            <span aria-current="page" className="text-ink-secondary">
                                {item.label}
                            </span>
                        )}
                    </li>
                ))}
            </ol>
        </nav>
    );
}

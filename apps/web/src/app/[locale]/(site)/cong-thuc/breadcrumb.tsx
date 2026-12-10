// Caption-sized breadcrumb trail for the recipe pages; the last crumb is the current page
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export type Crumb = { label: string; href?: string };

export function Breadcrumb({ items, className = '' }: { items: Crumb[]; className?: string }) {
    const t = useTranslations('common');

    return (
        <nav aria-label={t('breadcrumb')} className={className}>
            <ol className="flex flex-wrap items-center gap-x-2 text-xs font-medium tracking-[0.2px] text-ink-muted">
                {items.map((item, index) => (
                    <li key={`${item.label}-${index}`} className="inline-flex items-center gap-2">
                        {index > 0 ? <span aria-hidden="true">/</span> : null}
                        {item.href ? (
                            <Link href={item.href} className="hover:text-ink-brand hover:underline">
                                {item.label}
                            </Link>
                        ) : (
                            <span aria-current="page">{item.label}</span>
                        )}
                    </li>
                ))}
            </ol>
        </nav>
    );
}

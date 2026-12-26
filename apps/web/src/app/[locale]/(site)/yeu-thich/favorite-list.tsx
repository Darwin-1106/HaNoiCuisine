// Grid of saved restaurants; removing one deletes the favorite, hides the card and refreshes the page
'use client';

import { HeartOff, MapPin } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { FoodImage } from '@/components/ui/food-image';
import { contentLang } from '@/i18n/content';
import { Link } from '@/i18n/navigation';
import { apiFetch } from '@/lib/api/client';
import type { FavoriteItem } from '@/lib/api/types';
import { ProblemAlert, toProblem, type Problem } from '../quan-an/[slug]/action-problem';

const PATH = '/yeu-thich';

function itemsKey(items: FavoriteItem[]): string {
    return items.map((item) => item.slug).join(',');
}

export function FavoriteList({ items }: { items: FavoriteItem[] }) {
    const t = useTranslations('favorites.list');
    const lang = contentLang(useLocale());
    const router = useRouter();
    const [removed, setRemoved] = useState<string[]>([]);
    const [syncedKey, setSyncedKey] = useState(itemsKey(items));
    const [pending, setPending] = useState<string | null>(null);
    const [notice, setNotice] = useState('');
    const [problem, setProblem] = useState<Problem | null>(null);
    const statusRef = useRef<HTMLParagraphElement>(null);

    const incomingKey = itemsKey(items);
    if (incomingKey !== syncedKey) {
        setSyncedKey(incomingKey);
        setRemoved((current) => current.filter((slug) => items.some((item) => item.slug === slug)));
    }

    const remove = async (item: FavoriteItem) => {
        if (pending) {
            return;
        }
        setPending(item.slug);
        setProblem(null);
        setNotice('');
        try {
            await apiFetch(`/restaurants/${encodeURIComponent(item.slug)}/favorite`, { method: 'DELETE' });
            setRemoved((current) => [...current, item.slug]);
            setNotice(t('removed', { name: item.name }));
            statusRef.current?.focus();
            router.refresh();
        } catch (error) {
            setProblem(toProblem(error));
        } finally {
            setPending(null);
        }
    };

    const visible = items.filter((item) => !removed.includes(item.slug));

    return (
        <div className="flex flex-col">
            <p
                ref={statusRef}
                role="status"
                tabIndex={-1}
                className="text-sm/[22px] text-ink-success focus:outline-none not-empty:mb-4"
            >
                {notice}
            </p>
            <ProblemAlert problem={problem} path={PATH} className="not-empty:mb-4" />
            <ul aria-label={t('label')} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((item) => (
                    <li key={item.slug}>
                        <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-shadow hover:shadow-raised has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand">
                            <FoodImage
                                src={item.coverImage}
                                alt={t('imageAlt', { name: item.name })}
                                className="h-[180px] w-full"
                                sizes="(min-width: 1024px) 384px, (min-width: 640px) 50vw, 100vw"
                            />
                            <div className="flex flex-1 flex-col gap-2 px-6 py-4">
                                <h2 lang={lang} className="text-lg/[26px] font-semibold text-ink">
                                    <Link
                                        href={`/quan-an/${encodeURIComponent(item.slug)}`}
                                        className="after:absolute after:inset-0 hover:text-ink-brand focus-visible:outline-none"
                                    >
                                        {item.name}
                                    </Link>
                                </h2>
                                <p className="flex items-start gap-2 text-sm/[22px] text-ink-secondary">
                                    <MapPin aria-hidden="true" size={16} className="mt-[3px] shrink-0 text-ink-brand" />
                                    <span>
                                        <span className="sr-only">{t('address')}</span>
                                        <span lang={lang}>{item.address}</span>
                                    </span>
                                </p>
                                <div className="mt-auto pt-2">
                                    <button
                                        type="button"
                                        onClick={() => remove(item)}
                                        disabled={pending !== null}
                                        aria-label={t('removeNamed', { name: item.name })}
                                        className={buttonClasses('ghost', 'sm', 'relative z-10 -ml-4')}
                                    >
                                        <HeartOff aria-hidden="true" size={16} />
                                        {pending === item.slug ? t('removing') : t('remove')}
                                    </button>
                                </div>
                            </div>
                        </article>
                    </li>
                ))}
            </ul>
        </div>
    );
}

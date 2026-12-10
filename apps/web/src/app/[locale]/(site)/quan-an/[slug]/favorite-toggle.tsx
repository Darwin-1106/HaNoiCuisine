// Save-to-favorites toggle: optimistic PUT or DELETE on the restaurant favorite, rolled back when the request fails
'use client';

import { Heart } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { apiFetch } from '@/lib/api/client';
import { ProblemAlert, toProblem, type Problem } from './action-problem';

type FavoriteToggleProps = { slug: string; path: string; initialSaved: boolean };

export function FavoriteToggle({ slug, path, initialSaved }: FavoriteToggleProps) {
    const t = useTranslations('restaurantDetail.favorite');
    const router = useRouter();
    const [saved, setSaved] = useState(initialSaved);
    const [syncedSaved, setSyncedSaved] = useState(initialSaved);
    const [problem, setProblem] = useState<Problem | null>(null);
    const [notice, setNotice] = useState('');
    const pending = useRef(false);

    if (initialSaved !== syncedSaved) {
        setSyncedSaved(initialSaved);
        setSaved(initialSaved);
    }

    const toggle = async () => {
        if (pending.current) {
            return;
        }
        pending.current = true;
        const next = !saved;
        setSaved(next);
        setProblem(null);
        setNotice('');
        try {
            await apiFetch(`/restaurants/${encodeURIComponent(slug)}/favorite`, { method: next ? 'PUT' : 'DELETE' });
            setNotice(next ? t('saved') : t('removed'));
            router.refresh();
        } catch (error) {
            setSaved(!next);
            setProblem(toProblem(error));
        } finally {
            pending.current = false;
        }
    };

    return (
        <div className="flex flex-col">
            <button
                type="button"
                aria-pressed={saved}
                onClick={toggle}
                className={buttonClasses(
                    'secondary',
                    'md',
                    saved ? 'w-full border-line-brand text-ink-brand' : 'w-full',
                )}
            >
                <Heart aria-hidden="true" size={16} className={saved ? 'fill-current' : ''} />
                {t('save')}
            </button>
            <p role="status" className="text-center text-sm/[22px] text-ink-secondary not-empty:mt-2">
                {notice}
                {notice && saved ? (
                    <>
                        {' '}
                        <Link
                            href="/yeu-thich"
                            className="font-semibold text-ink-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                            {t('viewList')}
                        </Link>
                    </>
                ) : null}
            </p>
            <ProblemAlert problem={problem} path={path} className="not-empty:mt-2" />
        </div>
    );
}

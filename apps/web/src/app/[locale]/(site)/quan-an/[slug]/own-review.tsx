// The signed-in reader's own review: write, show, edit or delete it, then refresh the page so the list and rating follow
'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { RatingStars } from '@/components/ui/rating-stars';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import type { Review } from '@/lib/api/types';
import { ProblemAlert, toProblem, type Problem } from './action-problem';
import { revalidateRestaurant } from './actions';
import { ReviewForm, type ReviewFormResult } from './review-form';

type Mode = 'idle' | 'form' | 'confirm-delete';

type OwnReviewProps = { slug: string; path: string; initialReview: Review | null };

function reviewKey(review: Review | null): string {
    return review ? `${review.id}:${review.rating}:${review.comment ?? ''}` : 'none';
}

export function OwnReview({ slug, path, initialReview }: OwnReviewProps) {
    const t = useTranslations('reviews.own');
    const router = useRouter();
    const [review, setReview] = useState(initialReview);
    const [syncedKey, setSyncedKey] = useState(reviewKey(initialReview));
    const [mode, setMode] = useState<Mode>('idle');
    const [notice, setNotice] = useState('');
    const [problem, setProblem] = useState<Problem | null>(null);
    const [deleting, setDeleting] = useState(false);
    const openerRef = useRef<HTMLButtonElement>(null);
    const deleteRef = useRef<HTMLButtonElement>(null);
    const keepRef = useRef<HTMLButtonElement>(null);
    const restoreFocus = useRef<'opener' | 'delete' | null>(null);
    const base = `/restaurants/${encodeURIComponent(slug)}/reviews`;

    const refresh = async () => {
        await revalidateRestaurant(slug).catch(() => undefined);
        router.refresh();
    };

    const incomingKey = reviewKey(initialReview);
    if (incomingKey !== syncedKey) {
        setSyncedKey(incomingKey);
        setReview(initialReview);
    }

    useEffect(() => {
        if (mode === 'confirm-delete') {
            keepRef.current?.focus();
        } else if (mode === 'idle' && restoreFocus.current) {
            const target = restoreFocus.current === 'delete' ? deleteRef.current : null;
            restoreFocus.current = null;
            (target ?? openerRef.current)?.focus();
        }
    }, [mode]);

    const open = (next: Mode) => {
        setNotice('');
        setProblem(null);
        setMode(next);
    };

    const close = (target: 'opener' | 'delete' = 'opener') => {
        restoreFocus.current = target;
        setMode('idle');
    };

    const loadExisting = async () => {
        try {
            const data = await apiFetch<{ review: Review }>(`${base}/me`);
            setReview(data.review);
            setNotice(t('conflict'));
            setMode('form');
        } catch (error) {
            setProblem(toProblem(error));
            setMode('idle');
        }
        void refresh();
    };

    const onDone = (result: ReviewFormResult) => {
        if (result.kind === 'conflict') {
            void loadExisting();
            return;
        }
        if (result.kind === 'missing') {
            setReview(null);
            setProblem(result.problem);
            close();
            void refresh();
            return;
        }
        setReview(result.review);
        setNotice(result.kind === 'created' ? t('created') : t('updated'));
        close();
        void refresh();
    };

    const remove = async () => {
        setDeleting(true);
        setProblem(null);
        try {
            await apiFetch(`${base}/me`, { method: 'DELETE' });
        } catch (error) {
            if (!(error instanceof ApiError && error.status === 404)) {
                setDeleting(false);
                setProblem(toProblem(error));
                return;
            }
        }
        setDeleting(false);
        setReview(null);
        setNotice(t('deleted'));
        close();
        void refresh();
    };

    return (
        <div className="flex flex-col">
            <p role="status" className="text-sm/[22px] text-ink-success not-empty:mb-4">
                {notice}
            </p>

            {mode === 'form' ? (
                <ReviewForm
                    key={reviewKey(review)}
                    slug={slug}
                    path={path}
                    initial={review}
                    onDone={onDone}
                    onCancel={() => close()}
                />
            ) : review ? (
                <section
                    aria-labelledby="danh-gia-cua-ban"
                    className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card md:p-6"
                >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h3 id="danh-gia-cua-ban" className="text-sm font-semibold text-ink">
                            {t('title')}
                        </h3>
                        <RatingStars value={review.rating} />
                    </div>
                    {review.comment ? (
                        <p className="text-base/[26px] break-words text-ink-secondary">{review.comment}</p>
                    ) : (
                        <p className="text-sm/[22px] text-ink-muted">{t('noComment')}</p>
                    )}
                    {mode === 'confirm-delete' ? (
                        <div
                            role="group"
                            aria-labelledby="xoa-danh-gia"
                            className="flex flex-col gap-3 rounded-[10px] border border-line-brand bg-brand-subtle p-4"
                        >
                            <p id="xoa-danh-gia" className="text-sm font-semibold text-ink">
                                {t('confirmDelete')}
                            </p>
                            <div className="flex flex-wrap gap-3">
                                <button
                                    type="button"
                                    onClick={remove}
                                    disabled={deleting}
                                    className={buttonClasses('primary', 'sm')}
                                >
                                    {deleting ? t('deleting') : t('deleteConfirmed')}
                                </button>
                                <button
                                    ref={keepRef}
                                    type="button"
                                    onClick={() => close('delete')}
                                    disabled={deleting}
                                    className={buttonClasses('secondary', 'sm')}
                                >
                                    {t('keep')}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-wrap gap-3">
                            <button
                                ref={openerRef}
                                type="button"
                                onClick={() => open('form')}
                                className={buttonClasses('secondary', 'sm')}
                            >
                                {t('edit')}
                            </button>
                            <button
                                ref={deleteRef}
                                type="button"
                                onClick={() => open('confirm-delete')}
                                className={buttonClasses('ghost', 'sm')}
                            >
                                {t('delete')}
                            </button>
                        </div>
                    )}
                </section>
            ) : (
                <div>
                    <button
                        ref={openerRef}
                        type="button"
                        onClick={() => open('form')}
                        className={buttonClasses('primary', 'md')}
                    >
                        {t('write')}
                    </button>
                </div>
            )}

            <ProblemAlert problem={problem} path={path} className="not-empty:mt-4" />
        </div>
    );
}

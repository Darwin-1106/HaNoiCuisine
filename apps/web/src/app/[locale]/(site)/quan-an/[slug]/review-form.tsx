// Create or edit form for the reader's own review: star rating, optional comment, client checks and API field errors
'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { useTranslations } from 'next-intl';
import { buttonClasses } from '@/components/ui/button';
import { apiFetch } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import type { Review } from '@/lib/api/types';
import { ProblemAlert, toProblem, type Problem } from './action-problem';
import { StarRatingInput } from './star-rating-input';

export const COMMENT_MAX = 2000;

type FieldErrors = { rating?: string; comment?: string };

type ErrorMessages = { rating: string; comment: string };

export type ReviewFormResult =
    | { kind: 'created'; review: Review }
    | { kind: 'updated'; review: Review }
    | { kind: 'conflict' }
    | { kind: 'missing'; problem: Problem };

type ReviewFormProps = {
    slug: string;
    path: string;
    initial: Review | null;
    onDone: (result: ReviewFormResult) => void;
    onCancel: () => void;
};

function mapFieldErrors(fieldErrors: Record<string, string[]>, messages: ErrorMessages): FieldErrors {
    const found: FieldErrors = {};
    if (fieldErrors.rating?.length) {
        found.rating = messages.rating;
    }
    if (fieldErrors.comment?.length) {
        found.comment = messages.comment;
    }
    return found;
}

export function ReviewForm({ slug, path, initial, onDone, onCancel }: ReviewFormProps) {
    const t = useTranslations('reviews.form');
    const commentId = useId();
    const [rating, setRating] = useState(initial?.rating ?? 0);
    const [comment, setComment] = useState(initial?.comment ?? '');
    const [errors, setErrors] = useState<FieldErrors>({});
    const [problem, setProblem] = useState<Problem | null>(null);
    const [pending, setPending] = useState(false);
    const commentRef = useRef<HTMLTextAreaElement>(null);
    const formRef = useRef<HTMLFormElement>(null);
    const messages: ErrorMessages = {
        rating: t('ratingError'),
        comment: t('commentError', { max: String(COMMENT_MAX) }),
    };

    useEffect(() => {
        const radios = formRef.current?.querySelectorAll<HTMLInputElement>('input[type="radio"]');
        const checked = Array.from(radios ?? []).find((radio) => radio.checked);
        (checked ?? radios?.[0])?.focus();
    }, []);

    const showErrors = (found: FieldErrors) => {
        flushSync(() => setErrors(found));
        if (found.rating) {
            formRef.current?.querySelector<HTMLInputElement>('input[type="radio"]')?.focus();
        } else if (found.comment) {
            commentRef.current?.focus();
        }
    };

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setProblem(null);
        const trimmed = comment.trim();
        const found: FieldErrors = {};
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            found.rating = messages.rating;
        }
        if (trimmed.length > COMMENT_MAX) {
            found.comment = messages.comment;
        }
        if (found.rating || found.comment) {
            showErrors(found);
            return;
        }
        setErrors({});
        const base = `/restaurants/${encodeURIComponent(slug)}/reviews`;
        const nextComment = trimmed || null;
        let changes: { rating?: number; comment?: string | null } = {};
        if (initial) {
            if (rating !== initial.rating) {
                changes.rating = rating;
            }
            if (nextComment !== initial.comment) {
                changes.comment = nextComment;
            }
            if (Object.keys(changes).length === 0) {
                onCancel();
                return;
            }
        } else {
            changes = nextComment ? { rating, comment: nextComment } : { rating };
        }
        setPending(true);
        try {
            if (initial) {
                await apiFetch(`${base}/me`, { method: 'PATCH', json: changes });
                onDone({ kind: 'updated', review: { ...initial, rating, comment: nextComment } });
            } else {
                const data = await apiFetch<{ review: Review }>(base, { method: 'POST', json: changes });
                onDone({ kind: 'created', review: data.review });
            }
        } catch (error) {
            setPending(false);
            if (error instanceof ApiError && error.status === 409 && !initial) {
                onDone({ kind: 'conflict' });
                return;
            }
            if (error instanceof ApiError && error.status === 404 && initial) {
                onDone({ kind: 'missing', problem: toProblem(error) });
                return;
            }
            if (error instanceof ApiError && error.status === 400) {
                const mapped = mapFieldErrors(error.fieldErrors, messages);
                if (mapped.rating || mapped.comment) {
                    showErrors(mapped);
                    return;
                }
            }
            setProblem(toProblem(error));
        }
    };

    const commentMessageId = `${commentId}-message`;
    const length = comment.trim().length;

    return (
        <form
            ref={formRef}
            noValidate
            onSubmit={onSubmit}
            aria-label={initial ? t('editLabel') : t('createLabel')}
            className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-4 shadow-card md:p-6"
        >
            <StarRatingInput
                value={rating}
                onChange={(value) => {
                    setRating(value);
                    setErrors((current) => ({ ...current, rating: undefined }));
                }}
                error={errors.rating}
            />
            <div className="flex flex-col gap-2">
                <label htmlFor={commentId} className="text-sm font-semibold text-ink">
                    {t('comment')} <span className="font-normal text-ink-muted">{t('optional')}</span>
                </label>
                <textarea
                    ref={commentRef}
                    id={commentId}
                    name="comment"
                    rows={4}
                    maxLength={COMMENT_MAX}
                    value={comment}
                    onChange={(event) => {
                        setComment(event.target.value);
                        setErrors((current) => ({ ...current, comment: undefined }));
                    }}
                    aria-invalid={errors.comment ? true : undefined}
                    aria-describedby={commentMessageId}
                    placeholder={t('placeholder')}
                    className={`w-full resize-y rounded-[10px] border bg-surface px-4 py-3 text-base/[26px] text-ink placeholder:text-ink-muted focus:border-line-brand focus:ring-1 focus:ring-line-brand focus:outline-none ${
                        errors.comment ? 'border-line-brand ring-1 ring-line-brand' : 'border-line-input'
                    }`}
                />
                <p
                    id={commentMessageId}
                    className={`text-xs font-medium tracking-[0.2px] ${errors.comment ? 'text-ink-brand' : 'text-ink-muted'}`}
                >
                    {errors.comment ?? t('characters', { length: String(length), max: String(COMMENT_MAX) })}
                </p>
            </div>
            <div className="flex flex-col">
                <ProblemAlert problem={problem} path={path} className="not-empty:mb-4" />
                <div className="flex flex-wrap gap-3">
                    <button type="submit" disabled={pending} className={buttonClasses('primary', 'md')}>
                        {pending ? t('sending') : initial ? t('save') : t('submit')}
                    </button>
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={pending}
                        className={buttonClasses('secondary', 'md')}
                    >
                        {t('cancel')}
                    </button>
                </div>
            </div>
        </form>
    );
}

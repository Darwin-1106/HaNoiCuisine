// Turn a failed review or favorite request into a localized message, with a sign-in link when the session expired
import { CircleAlert } from 'lucide-react';
import { useLocale, useTranslations, type Locale } from 'next-intl';
import { signInHref } from '@/components/layout/nav-items';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { ApiError } from '@/lib/api/errors';

export type Problem = { kind: 'session' } | { kind: 'network' } | { kind: 'api'; status: number; message: string };

export type StatusMessageKey =
    'badRequest' | 'forbidden' | 'notFound' | 'conflict' | 'tooManyRequests' | 'server' | 'generic';

export function toProblem(error: unknown): Problem {
    if (error instanceof ApiError) {
        return error.status === 401
            ? { kind: 'session' }
            : { kind: 'api', status: error.status, message: error.message };
    }
    return { kind: 'network' };
}

export function statusMessageKey(status: number): StatusMessageKey {
    if (status >= 500) {
        return 'server';
    }
    switch (status) {
        case 400:
        case 422:
            return 'badRequest';
        case 403:
            return 'forbidden';
        case 404:
            return 'notFound';
        case 409:
            return 'conflict';
        case 429:
            return 'tooManyRequests';
        default:
            return 'generic';
    }
}

type ProblemTranslator = ReturnType<typeof useTranslations<'restaurantDetail.problem'>>;

export function problemMessage(problem: Problem, locale: Locale, t: ProblemTranslator): string {
    if (problem.kind === 'session') {
        return t('sessionExpired');
    }
    if (problem.kind === 'network') {
        return t('network');
    }
    if (locale === routing.defaultLocale && problem.message) {
        return problem.message;
    }
    return t(`status.${statusMessageKey(problem.status)}`);
}

type ProblemAlertProps = { problem: Problem | null; path: string; className?: string };

export function ProblemAlert({ problem, path, className }: ProblemAlertProps) {
    const t = useTranslations('restaurantDetail.problem');
    const locale = useLocale();

    return (
        <div role="alert" className={className}>
            {problem ? (
                <p className="flex items-start gap-2.5 rounded-[10px] border border-line-brand bg-brand-subtle px-4 py-3 text-sm/[22px] text-ink-brand">
                    <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    <span>
                        {problemMessage(problem, locale, t)}
                        {problem.kind === 'session' ? (
                            <>
                                {' '}
                                <Link
                                    href={signInHref(path, locale)}
                                    className="font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                                >
                                    {t('signIn')}
                                </Link>
                            </>
                        ) : null}
                    </span>
                </p>
            ) : null}
        </div>
    );
}

// Turn a failed review or favorite request into a Vietnamese message, with a sign-in link when the session expired
import { CircleAlert } from 'lucide-react';
import Link from 'next/link';
import { signInHref } from '@/components/layout/nav-items';
import { ApiError } from '@/lib/api/errors';

export type Problem = { message: string; signIn: boolean };

export const SESSION_EXPIRED = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
export const NETWORK_ERROR = 'Không kết nối được máy chủ, vui lòng thử lại.';

export function toProblem(error: unknown): Problem {
    if (error instanceof ApiError) {
        return error.status === 401
            ? { message: SESSION_EXPIRED, signIn: true }
            : { message: error.message, signIn: false };
    }
    return { message: NETWORK_ERROR, signIn: false };
}

type ProblemAlertProps = { problem: Problem | null; path: string; className?: string };

export function ProblemAlert({ problem, path, className }: ProblemAlertProps) {
    return (
        <div role="alert" className={className}>
            {problem ? (
                <p className="flex items-start gap-2.5 rounded-[10px] border border-line-brand bg-brand-subtle px-4 py-3 text-sm/[22px] text-ink-brand">
                    <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    <span>
                        {problem.message}
                        {problem.signIn ? (
                            <>
                                {' '}
                                <Link
                                    href={signInHref(path)}
                                    className="font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                                >
                                    Đăng nhập
                                </Link>
                            </>
                        ) : null}
                    </span>
                </p>
            ) : null}
        </div>
    );
}

// Form-level error box for the auth forms and the mapping from a failed request to a safe Vietnamese message
import { CircleAlert } from 'lucide-react';
import { ApiError } from '@/lib/api/errors';

export const NETWORK_ERROR = 'Không kết nối được máy chủ, vui lòng thử lại.';

export function submitErrorMessage(error: unknown): string {
    return error instanceof ApiError ? error.message : NETWORK_ERROR;
}

export function FormAlert({ message }: { message: string | null }) {
    return (
        <div role="alert" className="empty:-mb-5">
            {message ? (
                <p className="flex items-start gap-2.5 rounded-[10px] border border-line-brand bg-brand-subtle px-4 py-3 text-sm/[22px] text-ink-brand">
                    <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    {message}
                </p>
            ) : null}
        </div>
    );
}

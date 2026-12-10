// Form-level error box for the auth forms and the mapping from a failed request to a catalogue message key
import { CircleAlert } from 'lucide-react';
import { ApiError } from '@/lib/api/errors';

export type SubmitErrorKey =
    | 'network'
    | 'invalidData'
    | 'invalidCredentials'
    | 'emailTaken'
    | 'forbidden'
    | 'tooManyLogins'
    | 'tooManyRegistrations'
    | 'generic';

export function submitErrorKey(error: unknown, form: 'login' | 'register'): SubmitErrorKey {
    if (!(error instanceof ApiError)) {
        return 'network';
    }
    switch (error.status) {
        case 400:
            return 'invalidData';
        case 401:
            return form === 'login' ? 'invalidCredentials' : 'generic';
        case 403:
            return 'forbidden';
        case 409:
            return form === 'register' ? 'emailTaken' : 'generic';
        case 429:
            return form === 'login' ? 'tooManyLogins' : 'tooManyRegistrations';
        default:
            return 'generic';
    }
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

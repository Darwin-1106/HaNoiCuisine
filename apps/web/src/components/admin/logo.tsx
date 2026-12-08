// HàNội Cuisine logo for the admin: bronze square mark with "H" and a Lora wordmark, in light or dark tone
export function AdminLogo({ tone = 'inverse' }: { tone?: 'inverse' | 'default' }) {
    return (
        <span className="inline-flex items-center gap-2.5">
            <span
                aria-hidden="true"
                className="flex size-9 items-center justify-center rounded-[10px] bg-brand font-serif text-title text-ink-inverse"
            >
                H
            </span>
            <span className={`font-serif text-title ${tone === 'inverse' ? 'text-ink-inverse' : 'text-ink'}`}>
                HàNội Cuisine
            </span>
        </span>
    );
}

// Page heading block: small uppercase eyebrow, Lora title and an optional one-line lead
import type { ReactNode } from 'react';

type PageHeaderProps = {
    eyebrow?: string;
    title: string;
    lead?: ReactNode;
    children?: ReactNode;
};

export function PageHeader({ eyebrow, title, lead, children }: PageHeaderProps) {
    return (
        <header className="flex flex-col gap-3 pt-10 pb-8 md:pt-16 md:pb-12">
            {eyebrow ? <p className="text-eyebrow font-medium text-ink-brand uppercase">{eyebrow}</p> : null}
            <h1 className="font-serif text-heading-s text-ink md:text-heading">{title}</h1>
            {lead ? <p className="max-w-2xl text-base text-ink-secondary">{lead}</p> : null}
            {children}
        </header>
    );
}

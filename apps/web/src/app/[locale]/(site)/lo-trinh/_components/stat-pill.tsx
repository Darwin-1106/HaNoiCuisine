// Rounded fact pill with a brand icon, used for stop counts and time ranges on itinerary pages
import type { LucideIcon } from 'lucide-react';

type StatPillProps = { icon: LucideIcon; label: string; children: string };

export function StatPill({ icon: Icon, label, children }: StatPillProps) {
    return (
        <li className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-2 text-xs font-medium tracking-[0.2px] text-ink md:gap-2 md:px-4 md:py-2.5 md:text-sm md:tracking-normal">
            <Icon aria-hidden="true" className="size-3.5 text-ink-brand md:size-[18px]" />
            <span className="sr-only">{label}: </span>
            {children}
        </li>
    );
}

// Centered page width wrapper with the standard side gutters
import type { ReactNode } from 'react';

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
    return <div className={`mx-auto w-full max-w-7xl px-6 ${className}`.trim()}>{children}</div>;
}

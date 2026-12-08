// Accept only same-origin relative paths as redirect targets, so ?next= cannot send users to another site
export function safeNextPath(value: string | string[] | undefined | null, fallback = '/'): string {
    const raw = Array.isArray(value) ? value[0] : value;
    if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) {
        return fallback;
    }
    try {
        const url = new URL(raw, 'http://local.invalid');
        if (url.origin !== 'http://local.invalid') {
            return fallback;
        }
        const path = `${url.pathname}${url.search}${url.hash}`;
        return path.startsWith('//') ? fallback : path;
    } catch {
        return fallback;
    }
}

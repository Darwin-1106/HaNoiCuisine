// Read page query strings safely: first value only, trimmed text, slugs and positive integers
export type SearchParams = Record<string, string | string[] | undefined>;

export function getParam(params: SearchParams, key: string): string | undefined {
    const raw = params[key];
    const value = (Array.isArray(raw) ? raw[0] : raw)?.trim();
    return value ? value : undefined;
}

export function getText(params: SearchParams, key: string, maxLength = 100): string | undefined {
    const value = getParam(params, key);
    return value ? value.slice(0, maxLength) : undefined;
}

export function getSlug(params: SearchParams, key: string): string | undefined {
    const value = getParam(params, key);
    return value && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? value : undefined;
}

export function getPositiveInt(params: SearchParams, key: string, max = 10_000_000): number | undefined {
    const value = getParam(params, key);
    if (!value || !/^\d+$/.test(value)) {
        return undefined;
    }
    const number = Number(value);
    return number >= 1 && number <= max ? number : undefined;
}

export function getPage(params: SearchParams): number {
    return getPositiveInt(params, 'page', 10_000) ?? 1;
}

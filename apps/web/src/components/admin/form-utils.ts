// Form helpers shared by admin forms: slugs, nullable text, integers, changed-field diffs and API field errors
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugify(value: string, maxLength = 220): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, maxLength)
        .replace(/-+$/g, '');
}

export function isSlug(value: string, maxLength = 220): boolean {
    return value.length <= maxLength && SLUG_PATTERN.test(value);
}

export function toNullable(value: string): string | null {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
}

export function parseInteger(value: string, min: number, max: number): number | null | 'invalid' {
    const trimmed = value.trim();
    if (!trimmed) {
        return null;
    }
    if (!/^-?\d+$/.test(trimmed)) {
        return 'invalid';
    }
    const number = Number(trimmed);
    return Number.isSafeInteger(number) && number >= min && number <= max ? number : 'invalid';
}

function sameValue(a: unknown, b: unknown): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
}

export function changedFields<T extends Record<string, unknown>>(initial: Partial<T>, current: T): Partial<T> {
    const changes: Partial<T> = {};
    for (const key of Object.keys(current) as Array<keyof T>) {
        if (!sameValue(initial[key], current[key])) {
            changes[key] = current[key];
        }
    }
    return changes;
}

export const GENERIC_FIELD_ERROR = 'Giá trị không hợp lệ.';

export function localizeFieldErrors(
    fieldErrors: Record<string, string[]>,
    messages: Record<string, string> = {},
): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [key, list] of Object.entries(fieldErrors)) {
        if (!list || list.length === 0) {
            continue;
        }
        const vietnamese = list.find((message) => /[^\u0020-\u007e]/.test(message));
        result[key] = vietnamese ?? messages[key] ?? GENERIC_FIELD_ERROR;
    }
    return result;
}

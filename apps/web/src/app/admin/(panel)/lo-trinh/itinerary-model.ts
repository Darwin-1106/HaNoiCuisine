// Itinerary form model: draft rows, API limits, per-stop validation, write bodies and changed-field diffs
import type {
    AdminItineraryCreateBody,
    AdminItineraryDetail,
    AdminItineraryUpdateBody,
    AdminStopInput,
    TimeSlot,
} from '@/lib/api/admin-types';
import { changedFields, isSlug, toNullable } from '@/components/admin/form-utils';

export const TITLE_MAX = 250;
export const SLUG_MAX = 270;
export const DESCRIPTION_MAX = 10_000;
export const NOTE_MAX = 500;
export const STOPS_MAX = 50;
export const START_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const TIME_SLOTS: TimeSlot[] = ['MORNING', 'NOON', 'AFTERNOON', 'EVENING'];

export const SLOT_LONG: Record<TimeSlot, string> = {
    MORNING: 'Buổi sáng',
    NOON: 'Buổi trưa',
    AFTERNOON: 'Buổi chiều',
    EVENING: 'Buổi tối',
};

export const SLOT_SHORT: Record<TimeSlot, string> = {
    MORNING: 'Sáng',
    NOON: 'Trưa',
    AFTERNOON: 'Chiều',
    EVENING: 'Tối',
};

export const STOP_NEEDS_PLACE = 'Điểm dừng cần có quán hoặc món.';
export const STOP_BAD_TIME = 'Giờ cần có dạng HH:MM, ví dụ 07:30.';
export const STOP_LONG_NOTE = `Ghi chú tối đa ${NOTE_MAX} ký tự.`;

export type StopDraft = {
    key: string;
    timeSlot: TimeSlot;
    startTime: string;
    restaurantId: string;
    dishId: string;
    note: string;
};

export type ItineraryDraft = {
    title: string;
    slug: string;
    description: string;
    stops: StopDraft[];
};

export type StopErrors = { place?: string; startTime?: string; note?: string };

export type ItineraryFieldErrors = { title?: string; slug?: string; description?: string };

export type ItineraryOption = { value: string; label: string };

let keySeed = 0;

export function newStopKey(): string {
    keySeed += 1;
    return `new-${keySeed}`;
}

export function emptyStop(timeSlot: TimeSlot = 'MORNING'): StopDraft {
    return { key: newStopKey(), timeSlot, startTime: '', restaurantId: '', dishId: '', note: '' };
}

export function emptyDraft(): ItineraryDraft {
    return { title: '', slug: '', description: '', stops: [] };
}

export function draftFromDetail(itinerary: AdminItineraryDetail): ItineraryDraft {
    return {
        title: itinerary.title,
        slug: itinerary.slug,
        description: itinerary.description ?? '',
        stops: itinerary.stops.map((stop) => ({
            key: `saved-${stop.id}`,
            timeSlot: stop.timeSlot,
            startTime: stop.startTime ?? '',
            restaurantId: stop.restaurant ? String(stop.restaurant.id) : '',
            dishId: stop.dish ? String(stop.dish.id) : '',
            note: stop.note ?? '',
        })),
    };
}

export function validateStop(stop: StopDraft): StopErrors {
    const errors: StopErrors = {};
    if (!stop.restaurantId && !stop.dishId) {
        errors.place = STOP_NEEDS_PLACE;
    }
    if (stop.startTime && !START_TIME_PATTERN.test(stop.startTime)) {
        errors.startTime = STOP_BAD_TIME;
    }
    if (stop.note.trim().length > NOTE_MAX) {
        errors.note = STOP_LONG_NOTE;
    }
    return errors;
}

export function hasStopErrors(errors: StopErrors): boolean {
    return Boolean(errors.place || errors.startTime || errors.note);
}

export function invalidStopNumbers(stops: StopDraft[]): number[] {
    return stops.flatMap((stop, index) => (hasStopErrors(validateStop(stop)) ? [index + 1] : []));
}

export function invalidStopsMessage(numbers: number[]): string | null {
    if (numbers.length === 0) {
        return null;
    }
    return `${numbers.length} điểm dừng chưa hợp lệ (điểm ${numbers.join(', ')}). Sửa xong mới lưu được.`;
}

export function validateInfo(draft: ItineraryDraft): ItineraryFieldErrors {
    const errors: ItineraryFieldErrors = {};
    const title = draft.title.trim();
    const slug = draft.slug.trim();
    if (!title) {
        errors.title = 'Nhập tiêu đề lộ trình.';
    } else if (title.length > TITLE_MAX) {
        errors.title = `Tiêu đề tối đa ${TITLE_MAX} ký tự.`;
    }
    if (!slug) {
        errors.slug = 'Nhập slug.';
    } else if (!isSlug(slug, SLUG_MAX)) {
        errors.slug = `Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang, tối đa ${SLUG_MAX} ký tự.`;
    }
    if (draft.description.trim().length > DESCRIPTION_MAX) {
        errors.description = `Mô tả tối đa ${DESCRIPTION_MAX.toLocaleString('vi-VN')} ký tự.`;
    }
    return errors;
}

function toId(value: string): number | null {
    return value ? Number(value) : null;
}

export function toStopInput(stop: StopDraft): AdminStopInput {
    return {
        timeSlot: stop.timeSlot,
        startTime: stop.startTime ? stop.startTime : null,
        restaurantId: toId(stop.restaurantId),
        dishId: toId(stop.dishId),
        note: toNullable(stop.note),
    };
}

export function toCreateBody(draft: ItineraryDraft): AdminItineraryCreateBody {
    return {
        title: draft.title.trim(),
        slug: draft.slug.trim(),
        description: toNullable(draft.description),
        stops: draft.stops.map(toStopInput),
    };
}

export function toUpdateBody(initial: ItineraryDraft, current: ItineraryDraft): AdminItineraryUpdateBody {
    return changedFields<Required<AdminItineraryCreateBody>>(
        toCreateBody(initial) as Required<AdminItineraryCreateBody>,
        toCreateBody(current) as Required<AdminItineraryCreateBody>,
    );
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
    if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
        return items;
    }
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    return next;
}

export function ensureOptions(
    options: ItineraryOption[],
    picked: Array<{ id: number; name: string } | null>,
): ItineraryOption[] {
    const known = new Set(options.map((option) => option.value));
    const extra: ItineraryOption[] = [];
    for (const item of picked) {
        if (item && !known.has(String(item.id))) {
            known.add(String(item.id));
            extra.push({ value: String(item.id), label: item.name });
        }
    }
    return extra.length > 0 ? [...options, ...extra] : options;
}

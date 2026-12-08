// Itinerary model tests: stop validation, invalid-stop summary, write bodies, PATCH diffs, reorder and option merging
import { describe, expect, it } from 'vitest';
import {
    draftFromDetail,
    emptyStop,
    ensureOptions,
    invalidStopNumbers,
    invalidStopsMessage,
    moveItem,
    STOP_BAD_TIME,
    STOP_LONG_NOTE,
    STOP_NEEDS_PLACE,
    toCreateBody,
    toUpdateBody,
    validateInfo,
    validateStop,
    type StopDraft,
} from '../itinerary-model';
import { oneDayAdmin } from './fixtures';

function stop(patch: Partial<StopDraft> = {}): StopDraft {
    return { ...emptyStop(), restaurantId: '1', ...patch };
}

describe('validateStop', () => {
    it('requires a restaurant or a dish', () => {
        expect(validateStop(stop({ restaurantId: '' }))).toEqual({ place: STOP_NEEDS_PLACE });
        expect(validateStop(stop({ restaurantId: '', dishId: '2' }))).toEqual({});
        expect(validateStop(stop())).toEqual({});
    });

    it('accepts only zero-padded 24h HH:MM start times or none', () => {
        for (const good of ['', '00:00', '07:30', '19:05', '23:59']) {
            expect(validateStop(stop({ startTime: good })).startTime).toBeUndefined();
        }
        for (const bad of ['7:30', '24:00', '12:60', '1230', '12:3', 'ab:cd']) {
            expect(validateStop(stop({ startTime: bad })).startTime).toBe(STOP_BAD_TIME);
        }
    });

    it('limits the trimmed note to 500 characters', () => {
        expect(validateStop(stop({ note: ` ${'a'.repeat(500)} ` })).note).toBeUndefined();
        expect(validateStop(stop({ note: 'a'.repeat(501) })).note).toBe(STOP_LONG_NOTE);
    });
});

describe('invalid stop summary', () => {
    it('lists the 1-based numbers of invalid stops', () => {
        const stops = [stop(), stop({ restaurantId: '' }), stop(), stop({ startTime: '9:00' })];
        expect(invalidStopNumbers(stops)).toEqual([2, 4]);
        expect(invalidStopsMessage([4])).toBe('1 điểm dừng chưa hợp lệ (điểm 4). Sửa xong mới lưu được.');
        expect(invalidStopsMessage([2, 4])).toBe('2 điểm dừng chưa hợp lệ (điểm 2, 4). Sửa xong mới lưu được.');
        expect(invalidStopsMessage([])).toBeNull();
    });
});

describe('validateInfo', () => {
    it('requires a title and a valid slug within the API limits', () => {
        expect(validateInfo({ title: ' ', slug: '', description: '', stops: [] })).toEqual({
            title: 'Nhập tiêu đề lộ trình.',
            slug: 'Nhập slug.',
        });
        const long = validateInfo({
            title: 'a'.repeat(251),
            slug: 'Pho-Bo',
            description: 'x'.repeat(10_001),
            stops: [],
        });
        expect(Object.keys(long)).toEqual(['title', 'slug', 'description']);
        expect(validateInfo({ title: 'Sáng phố cổ', slug: 'sang-pho-co', description: '', stops: [] })).toEqual({});
        expect(validateInfo({ title: 'a', slug: 'a'.repeat(271), description: '', stops: [] }).slug).toBeDefined();
    });
});

describe('write bodies', () => {
    it('maps read stops to drafts and back to the strict write shape', () => {
        const draft = draftFromDetail(oneDayAdmin);
        expect(draft.stops.map((item) => item.key)).toEqual(['saved-11', 'saved-12']);
        expect(toCreateBody(draft)).toEqual({
            title: '1 ngày ăn gì ở Hà Nội',
            slug: '1-ngay-an-gi-o-ha-noi',
            description: 'Lộ trình ăn uống từ sáng đến tối.',
            stops: [
                {
                    timeSlot: 'MORNING',
                    startTime: '07:00',
                    restaurantId: 1,
                    dishId: 1,
                    note: 'Đến trước 7 giờ để tránh xếp hàng.',
                },
                { timeSlot: 'NOON', startTime: null, restaurantId: null, dishId: 2, note: null },
            ],
        });
    });

    it('trims text and turns empty optional text into null', () => {
        const body = toCreateBody({
            title: '  Ăn tối  ',
            slug: 'an-toi',
            description: '   ',
            stops: [stop({ note: '  ' })],
        });
        expect(body.title).toBe('Ăn tối');
        expect(body.description).toBeNull();
        expect(body.stops?.[0].note).toBeNull();
    });

    it('sends only changed fields on edit, and the whole stops list when any stop changed', () => {
        const initial = draftFromDetail(oneDayAdmin);
        expect(toUpdateBody(initial, initial)).toEqual({});
        expect(toUpdateBody(initial, { ...initial, title: 'Mới' })).toEqual({ title: 'Mới' });
        expect(toUpdateBody(initial, { ...initial, description: '' })).toEqual({ description: null });
        const reordered = { ...initial, stops: moveItem(initial.stops, 1, 0) };
        const body = toUpdateBody(initial, reordered);
        expect(Object.keys(body)).toEqual(['stops']);
        expect(body.stops?.map((item) => item.timeSlot)).toEqual(['NOON', 'MORNING']);
    });
});

describe('helpers', () => {
    it('moves items and ignores out-of-range moves', () => {
        expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
        expect(moveItem(['a', 'b'], 0, 2)).toEqual(['a', 'b']);
    });

    it('adds picked items that are missing from the options', () => {
        const options = [{ value: '1', label: 'Phở bò' }];
        expect(ensureOptions(options, [{ id: 1, name: 'Phở bò' }, null])).toBe(options);
        expect(
            ensureOptions(options, [
                { id: 9, name: 'Chả cá' },
                { id: 9, name: 'Chả cá' },
            ]),
        ).toEqual([...options, { value: '9', label: 'Chả cá' }]);
    });
});

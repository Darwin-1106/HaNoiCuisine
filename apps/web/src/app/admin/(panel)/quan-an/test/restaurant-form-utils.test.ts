// Restaurant form helpers: validation mirrors the API limits, bodies are trimmed and PATCH sends prices as a pair
import { describe, expect, it } from 'vitest';
import type { AdminRestaurant } from '@/lib/api/admin-types';
import { EMPTY_VALUES, toBody, toFormValues, updateBody, validateRestaurant } from '../restaurant-form-utils';

const phoThin: AdminRestaurant = {
    id: 1,
    name: 'Phở Thìn Lò Đúc',
    slug: 'pho-thin-lo-duc',
    address: '13 Lò Đúc',
    districtId: 2,
    openHours: '06:00 - 21:00',
    phone: null,
    description: 'Quán nổi tiếng với món Phở bò.',
    priceMin: 50000,
    priceMax: 80000,
    published: true,
};

const valid = { ...EMPTY_VALUES, name: ' Quán mới ', slug: 'quan-moi', address: ' 1 Hàng Bạc ', districtId: '2' };

describe('validateRestaurant', () => {
    it('builds a trimmed body with nulls for empty optional fields', () => {
        expect(validateRestaurant(valid, [1, 2])).toEqual({
            ok: true,
            body: {
                name: 'Quán mới',
                slug: 'quan-moi',
                address: '1 Hàng Bạc',
                districtId: 2,
                openHours: null,
                phone: null,
                description: null,
                priceMin: null,
                priceMax: null,
            },
        });
    });

    it('requires name, slug, address and a known district', () => {
        const result = validateRestaurant({ ...EMPTY_VALUES, name: '   ', districtId: '9' }, [1, 2]);
        expect(result).toEqual({
            ok: false,
            errors: {
                name: 'Nhập tên quán.',
                slug: 'Nhập slug.',
                address: 'Nhập địa chỉ.',
                districtId: 'Chọn một quận trong danh sách.',
            },
        });
    });

    it('rejects bad slugs and texts over the API limits', () => {
        const result = validateRestaurant(
            {
                ...valid,
                slug: 'Phở-Thìn',
                name: 'a'.repeat(201),
                openHours: 'x'.repeat(201),
                phone: '1'.repeat(31),
                description: 'd'.repeat(5001),
            },
            [2],
        );
        expect(result.ok).toBe(false);
        expect(!result.ok && Object.keys(result.errors).sort()).toEqual(
            ['description', 'name', 'openHours', 'phone', 'slug'].sort(),
        );
        expect(validateRestaurant({ ...valid, slug: `a${'-b'.repeat(110)}` }, [2])).toMatchObject({
            ok: false,
            errors: { slug: 'Slug tối đa 220 ký tự.' },
        });
        expect(validateRestaurant({ ...valid, phone: '1'.repeat(30), name: 'a'.repeat(200) }, [2]).ok).toBe(true);
    });

    it('needs both prices or neither, whole numbers, min not above max', () => {
        expect(validateRestaurant({ ...valid, priceMin: '50000' }, [2])).toMatchObject({
            ok: false,
            errors: { priceMax: 'Nhập cả hai mức giá hoặc để trống cả hai.' },
        });
        expect(validateRestaurant({ ...valid, priceMax: '50000' }, [2])).toMatchObject({
            ok: false,
            errors: { priceMin: 'Nhập cả hai mức giá hoặc để trống cả hai.' },
        });
        expect(validateRestaurant({ ...valid, priceMin: '90000', priceMax: '80000' }, [2])).toMatchObject({
            ok: false,
            errors: { priceMax: 'Giá cao nhất phải lớn hơn hoặc bằng giá thấp nhất.' },
        });
        expect(validateRestaurant({ ...valid, priceMin: '-1', priceMax: '1.5' }, [2])).toMatchObject({
            ok: false,
            errors: {
                priceMin: 'Giá phải là số nguyên từ 0 trở lên.',
                priceMax: 'Giá phải là số nguyên từ 0 trở lên.',
            },
        });
        expect(validateRestaurant({ ...valid, priceMin: '0', priceMax: '0' }, [2])).toMatchObject({
            ok: true,
            body: { priceMin: 0, priceMax: 0 },
        });
    });
});

describe('updateBody', () => {
    const initial = toBody(phoThin);

    it('keeps only changed fields', () => {
        expect(updateBody(initial, { ...initial, address: '15 Lò Đúc', phone: '0243' })).toEqual({
            address: '15 Lò Đúc',
            phone: '0243',
        });
        expect(updateBody(initial, { ...initial })).toEqual({});
    });

    it('sends both prices when either price changes', () => {
        expect(updateBody(initial, { ...initial, priceMax: 90000 })).toEqual({ priceMin: 50000, priceMax: 90000 });
        expect(updateBody(initial, { ...initial, priceMin: null, priceMax: null })).toEqual({
            priceMin: null,
            priceMax: null,
        });
    });

    it('round-trips stored values through the form unchanged', () => {
        const result = validateRestaurant(toFormValues(phoThin), [2]);
        expect(result.ok && updateBody(initial, result.body)).toEqual({});
    });
});

// Restaurant form values, client validation mirroring the admin API limits, and create/update body builders
import { changedFields, isSlug, parseInteger, toNullable } from '@/components/admin/form-utils';
import type { AdminRestaurant, AdminRestaurantCreateBody, AdminRestaurantUpdateBody } from '@/lib/api/admin-types';

export const PICKER_LIMIT = 20;

export const LIMITS = {
    name: 200,
    slug: 220,
    address: 300,
    openHours: 200,
    phone: 30,
    description: 5000,
    price: 2_147_483_647,
} as const;

export type RestaurantFormValues = {
    name: string;
    slug: string;
    address: string;
    districtId: string;
    openHours: string;
    phone: string;
    description: string;
    priceMin: string;
    priceMax: string;
};

export type RestaurantField = keyof RestaurantFormValues;

export type RestaurantFieldErrors = Partial<Record<RestaurantField, string>>;

export const EMPTY_VALUES: RestaurantFormValues = {
    name: '',
    slug: '',
    address: '',
    districtId: '',
    openHours: '',
    phone: '',
    description: '',
    priceMin: '',
    priceMax: '',
};

export const FIELD_MESSAGES: Record<RestaurantField, string> = {
    name: `Tên quán cần từ 1 đến ${LIMITS.name} ký tự.`,
    slug: 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang.',
    address: `Địa chỉ cần từ 1 đến ${LIMITS.address} ký tự.`,
    districtId: 'Chọn một quận trong danh sách.',
    openHours: `Giờ mở cửa tối đa ${LIMITS.openHours} ký tự.`,
    phone: `Điện thoại tối đa ${LIMITS.phone} ký tự.`,
    description: `Mô tả tối đa ${LIMITS.description.toLocaleString('vi-VN')} ký tự.`,
    priceMin: 'Giá phải là số nguyên từ 0 trở lên.',
    priceMax: 'Giá phải là số nguyên từ 0 trở lên.',
};

export function toFormValues(restaurant: AdminRestaurant): RestaurantFormValues {
    return {
        name: restaurant.name,
        slug: restaurant.slug,
        address: restaurant.address,
        districtId: String(restaurant.districtId),
        openHours: restaurant.openHours ?? '',
        phone: restaurant.phone ?? '',
        description: restaurant.description ?? '',
        priceMin: restaurant.priceMin === null ? '' : String(restaurant.priceMin),
        priceMax: restaurant.priceMax === null ? '' : String(restaurant.priceMax),
    };
}

export function toBody(restaurant: AdminRestaurant): AdminRestaurantCreateBody {
    return {
        name: restaurant.name,
        slug: restaurant.slug,
        address: restaurant.address,
        districtId: restaurant.districtId,
        openHours: restaurant.openHours,
        phone: restaurant.phone,
        description: restaurant.description,
        priceMin: restaurant.priceMin,
        priceMax: restaurant.priceMax,
    };
}

function requiredText(value: string, max: number, emptyMessage: string, longMessage: string): string | undefined {
    const trimmed = value.trim();
    if (!trimmed) {
        return emptyMessage;
    }
    return trimmed.length > max ? longMessage : undefined;
}

function optionalText(value: string, max: number, message: string): string | undefined {
    return value.trim().length > max ? message : undefined;
}

export type ValidationResult =
    { ok: true; body: AdminRestaurantCreateBody } | { ok: false; errors: RestaurantFieldErrors };

export function validateRestaurant(values: RestaurantFormValues, districtIds: number[]): ValidationResult {
    const errors: RestaurantFieldErrors = {};
    const name = requiredText(values.name, LIMITS.name, 'Nhập tên quán.', FIELD_MESSAGES.name);
    if (name) {
        errors.name = name;
    }
    const slug = values.slug.trim();
    if (!slug) {
        errors.slug = 'Nhập slug.';
    } else if (slug.length > LIMITS.slug) {
        errors.slug = `Slug tối đa ${LIMITS.slug} ký tự.`;
    } else if (!isSlug(slug, LIMITS.slug)) {
        errors.slug = FIELD_MESSAGES.slug;
    }
    const address = requiredText(values.address, LIMITS.address, 'Nhập địa chỉ.', FIELD_MESSAGES.address);
    if (address) {
        errors.address = address;
    }
    const districtId = Number(values.districtId);
    if (!values.districtId || !districtIds.includes(districtId)) {
        errors.districtId = FIELD_MESSAGES.districtId;
    }
    for (const field of ['openHours', 'phone', 'description'] as const) {
        const message = optionalText(values[field], LIMITS[field], FIELD_MESSAGES[field]);
        if (message) {
            errors[field] = message;
        }
    }
    const priceMin = parseInteger(values.priceMin, 0, LIMITS.price);
    const priceMax = parseInteger(values.priceMax, 0, LIMITS.price);
    if (priceMin === 'invalid') {
        errors.priceMin = FIELD_MESSAGES.priceMin;
    }
    if (priceMax === 'invalid') {
        errors.priceMax = FIELD_MESSAGES.priceMax;
    }
    if (priceMin !== 'invalid' && priceMax !== 'invalid') {
        if (priceMin === null && priceMax !== null) {
            errors.priceMin = 'Nhập cả hai mức giá hoặc để trống cả hai.';
        } else if (priceMin !== null && priceMax === null) {
            errors.priceMax = 'Nhập cả hai mức giá hoặc để trống cả hai.';
        } else if (priceMin !== null && priceMax !== null && priceMin > priceMax) {
            errors.priceMax = 'Giá cao nhất phải lớn hơn hoặc bằng giá thấp nhất.';
        }
    }
    if (Object.keys(errors).length > 0 || priceMin === 'invalid' || priceMax === 'invalid') {
        return { ok: false, errors };
    }
    return {
        ok: true,
        body: {
            name: values.name.trim(),
            slug,
            address: values.address.trim(),
            districtId,
            openHours: toNullable(values.openHours),
            phone: toNullable(values.phone),
            description: toNullable(values.description),
            priceMin,
            priceMax,
        },
    };
}

export function updateBody(
    initial: AdminRestaurantCreateBody,
    current: AdminRestaurantCreateBody,
): AdminRestaurantUpdateBody {
    const changes: AdminRestaurantUpdateBody = changedFields(initial, current);
    if ('priceMin' in changes || 'priceMax' in changes) {
        changes.priceMin = current.priceMin;
        changes.priceMax = current.priceMax;
    }
    return changes;
}

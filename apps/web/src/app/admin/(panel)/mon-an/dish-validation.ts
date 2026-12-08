// Dish form limits mirroring the admin API schema, client-side validation and Vietnamese field messages
import { isSlug } from '@/components/admin/form-utils';

export const DISH_LIMITS = { name: 200, slug: 220, description: 5000, originStory: 10000, bestMonths: 50 } as const;

export type DishFormValues = { name: string; slug: string; description: string; originStory: string };
export type DishField = keyof DishFormValues;
export type DishFormErrors = Partial<Record<DishField, string>>;

export const DISH_FIELDS: DishField[] = ['name', 'slug', 'description', 'originStory'];

const count = (value: number) => value.toLocaleString('vi-VN');

export const DISH_FIELD_MESSAGES: Record<DishField, string> = {
    name: `Tên món cần từ 1 đến ${count(DISH_LIMITS.name)} ký tự.`,
    slug: 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang.',
    description: `Mô tả tối đa ${count(DISH_LIMITS.description)} ký tự.`,
    originStory: `Câu chuyện tối đa ${count(DISH_LIMITS.originStory)} ký tự.`,
};

export function validateDish(values: DishFormValues): DishFormErrors {
    const errors: DishFormErrors = {};
    const name = values.name.trim();
    const slug = values.slug.trim();
    if (!name) {
        errors.name = 'Nhập tên món.';
    } else if (name.length > DISH_LIMITS.name) {
        errors.name = `Tên món tối đa ${count(DISH_LIMITS.name)} ký tự.`;
    }
    if (!slug) {
        errors.slug = 'Nhập slug.';
    } else if (slug.length > DISH_LIMITS.slug) {
        errors.slug = `Slug tối đa ${count(DISH_LIMITS.slug)} ký tự.`;
    } else if (!isSlug(slug, DISH_LIMITS.slug)) {
        errors.slug = DISH_FIELD_MESSAGES.slug;
    }
    if (values.description.trim().length > DISH_LIMITS.description) {
        errors.description = DISH_FIELD_MESSAGES.description;
    }
    if (values.originStory.trim().length > DISH_LIMITS.originStory) {
        errors.originStory = DISH_FIELD_MESSAGES.originStory;
    }
    return errors;
}

export function validateBestMonths(value: string): string | undefined {
    return value.trim().length > DISH_LIMITS.bestMonths
        ? `Tháng ngon nhất tối đa ${DISH_LIMITS.bestMonths} ký tự.`
        : undefined;
}

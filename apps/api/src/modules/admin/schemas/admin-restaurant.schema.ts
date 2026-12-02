// Validate admin restaurant pagination, IDs, and visibility updates
import { z } from 'zod';

export const listAdminRestaurantsQuery = z.object({
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const adminRestaurantParams = z.object({
    id: z
        .string()
        .regex(/^[1-9][0-9]*$/)
        .transform(Number)
        .pipe(z.number().int().max(2_147_483_647)),
});

export const adminRestaurantDishParams = adminRestaurantParams.extend({
    dishId: adminRestaurantParams.shape.id,
});

export const saveAdminRestaurantDishBody = z.strictObject({
    signature: z.boolean(),
});

export const adminRestaurantTagParams = adminRestaurantParams.extend({
    tagId: adminRestaurantParams.shape.id,
});

export const saveAdminRestaurantTagBody = z.strictObject({});

export type SaveAdminRestaurantDishBody = z.infer<typeof saveAdminRestaurantDishBody>;

export const restaurantVisibilityBody = z.strictObject({ published: z.boolean() });

export type ListAdminRestaurantsQuery = z.infer<typeof listAdminRestaurantsQuery>;

const adminRestaurantFields = z.strictObject({
    name: z.string().trim().min(1).max(200),
    slug: z
        .string()
        .trim()
        .max(220)
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    address: z.string().trim().min(1).max(300),
    districtId: z.number().int().positive().max(2_147_483_647),
    openHours: z.string().trim().min(1).max(200).nullable().optional(),
    phone: z.string().trim().min(1).max(30).nullable().optional(),
    description: z.string().trim().min(1).max(5_000).nullable().optional(),
    priceMin: z.number().int().min(0).max(2_147_483_647).nullable().optional(),
    priceMax: z.number().int().min(0).max(2_147_483_647).nullable().optional(),
});

type RestaurantPriceRange = Pick<z.infer<typeof adminRestaurantFields>, 'priceMin' | 'priceMax'>;

function validatePriceRange({ priceMin, priceMax }: RestaurantPriceRange, ctx: z.RefinementCtx) {
    if ((priceMin === undefined && priceMax === undefined) || (priceMin === null && priceMax === null)) {
        return;
    }

    if (typeof priceMin !== 'number' || typeof priceMax !== 'number') {
        ctx.addIssue({
            code: 'custom',
            path: ['priceMax'],
            message: 'Cần gửi cả hai giá hoặc đặt cả hai thành null',
        });
        return;
    }

    if (priceMin > priceMax) {
        ctx.addIssue({
            code: 'custom',
            path: ['priceMax'],
            message: 'Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu',
        });
    }
}

export const createAdminRestaurantBody = adminRestaurantFields.superRefine(validatePriceRange);

export const updateAdminRestaurantBody = adminRestaurantFields
    .partial()
    .superRefine(validatePriceRange)
    .refine((body) => Object.values(body).some((value) => value !== undefined), {
        message: 'Cần gửi ít nhất một trường để cập nhật',
    });

export type CreateAdminRestaurantBody = z.infer<typeof createAdminRestaurantBody>;
export type UpdateAdminRestaurantBody = z.infer<typeof updateAdminRestaurantBody>;

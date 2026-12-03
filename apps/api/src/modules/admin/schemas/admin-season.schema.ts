// Validate admin season IDs and writes
import { z } from 'zod';

export const adminSeasonParams = z.object({
    id: z
        .string()
        .regex(/^[1-9][0-9]*$/)
        .transform(Number)
        .pipe(z.number().int().max(2_147_483_647)),
});

export const createAdminSeasonBody = z.strictObject({
    name: z.string().trim().min(1).max(50),
    slug: z
        .string()
        .trim()
        .max(50)
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});

export const updateAdminSeasonBody = createAdminSeasonBody
    .partial()
    .refine((body) => Object.keys(body).length > 0, { message: 'Cần gửi ít nhất một trường để cập nhật' });

export type CreateAdminSeasonBody = z.infer<typeof createAdminSeasonBody>;
export type UpdateAdminSeasonBody = z.infer<typeof updateAdminSeasonBody>;

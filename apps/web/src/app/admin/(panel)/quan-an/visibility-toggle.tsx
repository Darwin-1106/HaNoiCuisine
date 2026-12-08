// Optimistic public-visibility switch for one restaurant (PATCH /admin/restaurants/:id/visibility)
'use client';

import { useState } from 'react';
import { Toggle } from '@/components/admin/fields';
import { useAdminMutation } from '@/components/admin/use-admin-mutation';
import type { AdminRestaurantVisibilityResponse } from '@/lib/api/admin-types';
import { SignInAgainLink } from './sign-in-link';

export type VisibilityToggleProps = {
    restaurantId: number;
    restaurantName: string;
    published: boolean;
    variant?: 'row' | 'card';
};

export function VisibilityToggle({ restaurantId, restaurantName, published, variant = 'row' }: VisibilityToggleProps) {
    const [checked, setChecked] = useState(published);
    const mutation = useAdminMutation();
    const card = variant === 'card';

    const change = async (next: boolean) => {
        setChecked(next);
        const result = await mutation.run<AdminRestaurantVisibilityResponse>(
            `/admin/restaurants/${restaurantId}/visibility`,
            'PATCH',
            { published: next },
        );
        setChecked(result.ok ? result.data.restaurant.published : !next);
    };

    return (
        <div className="flex flex-col gap-1.5">
            <Toggle
                label={card ? 'Hiển thị công khai' : `Hiển thị công khai: ${restaurantName}`}
                description={card ? 'Tắt để ẩn quán khỏi trang web.' : undefined}
                hideLabel={!card}
                checked={checked}
                pending={mutation.pending}
                onChange={change}
                className={card ? '' : 'justify-start'}
            />
            {mutation.error ? (
                <p role="alert" className="text-xs/4 font-medium text-ink-brand">
                    {mutation.error} {mutation.status === 401 ? <SignInAgainLink /> : null}
                </p>
            ) : null}
        </div>
    );
}

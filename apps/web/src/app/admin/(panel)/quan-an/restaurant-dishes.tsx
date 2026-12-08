// Dishes linked to a restaurant: signature switch, unlink, and a searchable picker that links more dishes
'use client';

import { useId, useState } from 'react';
import { adminButton, iconButtonClass } from '@/components/admin/button';
import { Toggle } from '@/components/admin/fields';
import { AdminIcon } from '@/components/admin/icons';
import { FormCard } from '@/components/admin/layout-blocks';
import { Notice } from '@/components/admin/notice';
import { useAdminMutation } from '@/components/admin/use-admin-mutation';
import type {
    AdminDishListItem,
    AdminRestaurantDishLink,
    AdminRestaurantDishResponse,
    Page,
} from '@/lib/api/admin-types';
import { PickerSearch } from './picker-search';
import { SignInAgainLink } from './sign-in-link';
import { useAdminSearch } from './use-admin-search';

export type RestaurantDishesProps = {
    restaurantId: number;
    links: AdminRestaurantDishLink[];
    dishes: Page<AdminDishListItem>;
};

function MutationError({ error, status }: { error: string | null; status: number | null }) {
    if (!error) {
        return null;
    }
    return (
        <p role="alert" className="text-xs/4 font-medium text-ink-brand">
            {error} {status === 401 ? <SignInAgainLink /> : null}
        </p>
    );
}

function DishLinkRow({ restaurantId, link }: { restaurantId: number; link: AdminRestaurantDishLink }) {
    const [signature, setSignature] = useState(link.signature);
    const toggleMutation = useAdminMutation();
    const removeMutation = useAdminMutation();
    const path = `/admin/restaurants/${restaurantId}/dishes/${link.dish.id}`;
    const busy = toggleMutation.pending || removeMutation.pending;

    const changeSignature = async (next: boolean) => {
        setSignature(next);
        const result = await toggleMutation.run<AdminRestaurantDishResponse>(path, 'PUT', { signature: next });
        setSignature(result.ok ? result.data.restaurantDish.signature : !next);
    };

    return (
        <li className="flex flex-col gap-2 rounded-xl border border-line px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-4">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-sm/5 font-semibold text-ink">{link.dish.name}</span>
                    <span className="truncate text-xs/4 font-medium text-ink-muted">/mon-an/{link.dish.slug}</span>
                </div>
                <div className="flex items-center gap-3">
                    <span aria-hidden="true" className="text-sm/[22px] text-ink-secondary">
                        Món ký tên
                    </span>
                    <Toggle
                        label={`Món ký tên: ${link.dish.name}`}
                        hideLabel
                        checked={signature}
                        pending={toggleMutation.pending}
                        disabled={removeMutation.pending}
                        onChange={changeSignature}
                    />
                </div>
                <button
                    type="button"
                    disabled={busy}
                    aria-busy={removeMutation.pending ? true : undefined}
                    onClick={() => removeMutation.run(path, 'DELETE')}
                    className={iconButtonClass}
                >
                    <AdminIcon name="trash" className="size-[18px]" />
                    <span className="sr-only">Gỡ {link.dish.name} khỏi quán</span>
                </button>
            </div>
            <MutationError error={toggleMutation.error} status={toggleMutation.status} />
            <MutationError error={removeMutation.error} status={removeMutation.status} />
        </li>
    );
}

export function RestaurantDishes({ restaurantId, links, dishes }: RestaurantDishesProps) {
    const pickerId = useId();
    const [open, setOpen] = useState(false);
    const [added, setAdded] = useState<string | null>(null);
    const search = useAdminSearch('/admin/dishes', dishes);
    const addMutation = useAdminMutation();
    const linkedIds = new Set(links.map((link) => link.dish.id));

    const add = async (dish: AdminDishListItem) => {
        setAdded(null);
        const result = await addMutation.run(`/admin/restaurants/${restaurantId}/dishes/${dish.id}`, 'PUT', {
            signature: false,
        });
        if (result.ok) {
            setAdded(`Đã gắn ${dish.name}.`);
        }
    };

    return (
        <FormCard
            title="Món ăn của quán"
            description="Gắn món có sẵn vào quán; đánh dấu món ký tên để hiện nổi bật trên trang quán."
        >
            {links.length === 0 ? (
                <p className="text-sm/[22px] text-ink-muted">Quán chưa có món nào.</p>
            ) : (
                <ul aria-label="Món đã gắn" className="flex flex-col gap-2.5">
                    {links.map((link) => (
                        <DishLinkRow key={link.dish.id} restaurantId={restaurantId} link={link} />
                    ))}
                </ul>
            )}
            <div>
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={pickerId}
                    onClick={() => setOpen((value) => !value)}
                    className={adminButton('secondary')}
                >
                    <AdminIcon name={open ? 'close' : 'plus'} className="size-4" />
                    {open ? 'Đóng' : 'Gắn thêm món'}
                </button>
            </div>
            {open ? (
                <div id={pickerId} className="flex flex-col gap-3 rounded-xl bg-page p-4">
                    <PickerSearch label="Tìm món" placeholder="Nhập tên món" search={search} noun="món" />
                    {added ? <Notice tone="success">{added}</Notice> : null}
                    <MutationError error={addMutation.error} status={addMutation.status} />
                    {search.result.items.length === 0 ? (
                        <p className="text-sm/[22px] text-ink-muted">Không tìm thấy món phù hợp.</p>
                    ) : (
                        <ul aria-label="Kết quả tìm món" className="flex flex-col divide-y divide-line">
                            {search.result.items.map((dish) => {
                                const linked = linkedIds.has(dish.id);
                                return (
                                    <li key={dish.id} className="flex items-center justify-between gap-3 py-2">
                                        <span className="min-w-0 truncate text-sm/5 font-medium text-ink">
                                            {dish.name}
                                        </span>
                                        {linked ? (
                                            <span className="inline-flex items-center gap-1 text-xs/4 font-medium text-ink-success">
                                                <AdminIcon name="check" className="size-4" />
                                                Đã gắn
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={addMutation.pending}
                                                onClick={() => add(dish)}
                                                className={adminButton('ghost', 'md', 'min-h-9 px-3')}
                                                aria-label={`Gắn ${dish.name} vào quán`}
                                            >
                                                Gắn
                                            </button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            ) : null}
        </FormCard>
    );
}

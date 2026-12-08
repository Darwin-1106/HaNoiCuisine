// Restaurant tags: search admin tags and link or unlink each one (the API does not list current links)
'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { adminButton } from '@/components/admin/button';
import { AdminIcon } from '@/components/admin/icons';
import { FormCard } from '@/components/admin/layout-blocks';
import { useAdminMutation } from '@/components/admin/use-admin-mutation';
import type { AdminTagListItem, Page } from '@/lib/api/admin-types';
import { PickerSearch } from './picker-search';
import { SignInAgainLink } from './sign-in-link';
import { useAdminSearch } from './use-admin-search';

export type RestaurantTagsProps = { restaurantId: number; tags: Page<AdminTagListItem> };

type TagAction = 'linked' | 'unlinked';

const actionLabel: Record<TagAction, string> = { linked: 'Vừa gắn', unlinked: 'Vừa gỡ' };

export function RestaurantTags({ restaurantId, tags }: RestaurantTagsProps) {
    const pickerId = useId();
    const [open, setOpen] = useState(false);
    const [done, setDone] = useState<Record<number, TagAction>>({});
    const search = useAdminSearch('/admin/tags', tags);
    const mutation = useAdminMutation({ refresh: false });

    const apply = async (tag: AdminTagListItem, action: TagAction) => {
        const result = await mutation.run(
            `/admin/restaurants/${restaurantId}/tags/${tag.id}`,
            action === 'linked' ? 'PUT' : 'DELETE',
        );
        if (result.ok) {
            setDone((current) => ({ ...current, [tag.id]: action }));
        }
    };

    return (
        <FormCard
            title="Thẻ"
            description="Danh sách thẻ đang gắn chưa có trong dữ liệu quản trị. Chọn thẻ để gắn hoặc gỡ."
        >
            {tags.total === 0 ? (
                <p className="text-sm/[22px] text-ink-muted">
                    Chưa có thẻ nào.{' '}
                    <Link href="/admin/tag" className="font-semibold text-ink-brand underline underline-offset-2">
                        Tạo thẻ
                    </Link>
                </p>
            ) : (
                <>
                    <div>
                        <button
                            type="button"
                            aria-expanded={open}
                            aria-controls={pickerId}
                            onClick={() => setOpen((value) => !value)}
                            className={adminButton('secondary')}
                        >
                            <AdminIcon name={open ? 'close' : 'tag'} className="size-4" />
                            {open ? 'Đóng' : 'Gắn hoặc gỡ thẻ'}
                        </button>
                    </div>
                    {open ? (
                        <div id={pickerId} className="flex flex-col gap-3 rounded-xl bg-page p-4">
                            <PickerSearch label="Tìm thẻ" placeholder="Nhập tên thẻ" search={search} noun="thẻ" />
                            {mutation.error ? (
                                <p role="alert" className="text-xs/4 font-medium text-ink-brand">
                                    {mutation.error} {mutation.status === 401 ? <SignInAgainLink /> : null}
                                </p>
                            ) : null}
                            {search.result.items.length === 0 ? (
                                <p className="text-sm/[22px] text-ink-muted">Không tìm thấy thẻ phù hợp.</p>
                            ) : (
                                <ul aria-label="Kết quả tìm thẻ" className="flex flex-col divide-y divide-line">
                                    {search.result.items.map((tag) => (
                                        <li key={tag.id} className="flex flex-wrap items-center gap-3 py-2">
                                            <span className="min-w-0 flex-1 truncate text-sm/5 font-medium text-ink">
                                                {tag.name}
                                            </span>
                                            {done[tag.id] ? (
                                                <span className="rounded-full bg-success-subtle px-3 py-1 text-xs/4 font-medium text-ink-success">
                                                    {actionLabel[done[tag.id]]}
                                                </span>
                                            ) : null}
                                            <button
                                                type="button"
                                                disabled={mutation.pending}
                                                onClick={() => apply(tag, 'linked')}
                                                aria-label={`Gắn thẻ ${tag.name}`}
                                                className={adminButton('ghost', 'md', 'min-h-9 px-3')}
                                            >
                                                Gắn
                                            </button>
                                            <button
                                                type="button"
                                                disabled={mutation.pending}
                                                onClick={() => apply(tag, 'unlinked')}
                                                aria-label={`Gỡ thẻ ${tag.name}`}
                                                className={adminButton('ghost', 'md', 'min-h-9 px-3')}
                                            >
                                                Gỡ
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    ) : null}
                </>
            )}
        </FormCard>
    );
}

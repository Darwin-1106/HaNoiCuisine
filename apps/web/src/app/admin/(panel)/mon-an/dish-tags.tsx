// Dish tag links: show linked tags as removable pills (DELETE) and link another tag from a picker (PUT)
'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { adminButton } from '@/components/admin/button';
import { SelectField } from '@/components/admin/fields';
import { AdminIcon } from '@/components/admin/icons';
import { FormCard } from '@/components/admin/layout-blocks';
import { Notice } from '@/components/admin/notice';
import { useAdminMutation } from '@/components/admin/use-admin-mutation';
import type { AdminTagListItem } from '@/lib/api/admin-types';

export type DishTagsProps = {
    dishId: number;
    tags: AdminTagListItem[];
    linkedSlugs: string[] | null;
};

export function DishTags({ dishId, tags, linkedSlugs }: DishTagsProps) {
    const [linkedIds, setLinkedIds] = useState<number[]>(() =>
        tags.filter((tag) => linkedSlugs?.includes(tag.slug)).map((tag) => tag.id),
    );
    const [choice, setChoice] = useState('');
    const [choiceError, setChoiceError] = useState<string | undefined>();
    const [status, setStatus] = useState('');
    const mutation = useAdminMutation();

    const linked = tags.filter((tag) => linkedIds.includes(tag.id));
    const available = tags.filter((tag) => !linkedIds.includes(tag.id));

    const remove = async (tag: AdminTagListItem) => {
        setStatus('');
        setChoiceError(undefined);
        const result = await mutation.run(`/admin/dishes/${dishId}/tags/${tag.id}`, 'DELETE');
        if (result.ok) {
            setLinkedIds((current) => current.filter((id) => id !== tag.id));
            setStatus(`Đã gỡ tag ${tag.name}.`);
            document.getElementById('dish-tags-heading')?.focus();
        }
    };

    const add = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setStatus('');
        const tag = available.find((item) => String(item.id) === choice);
        if (!tag) {
            setChoiceError('Chọn một tag để gắn.');
            return;
        }
        setChoiceError(undefined);
        const result = await mutation.run(`/admin/dishes/${dishId}/tags/${tag.id}`, 'PUT', {});
        if (result.ok) {
            setLinkedIds((current) => [...current, tag.id]);
            setChoice('');
            setStatus(`Đã gắn tag ${tag.name}.`);
        }
    };

    return (
        <FormCard title="Tag" description="Gắn hoặc gỡ tag. Lưu ngay.">
            <h3 id="dish-tags-heading" tabIndex={-1} className="sr-only">
                Tag đang gắn
            </h3>
            {tags.length === 0 ? (
                <p className="text-sm/[22px] text-ink-muted">
                    Chưa có tag nào.{' '}
                    <Link href="/admin/tag" className="font-semibold text-ink-brand underline">
                        Tạo tag
                    </Link>
                </p>
            ) : (
                <>
                    {linkedSlugs === null ? (
                        <Notice tone="info">Chưa đọc được các tag đang gắn. Bạn vẫn có thể gắn thêm tag.</Notice>
                    ) : null}
                    {linked.length > 0 ? (
                        <ul aria-labelledby="dish-tags-heading" className="flex flex-wrap gap-2">
                            {linked.map((tag) => (
                                <li
                                    key={tag.id}
                                    className="inline-flex items-center gap-1 rounded-full bg-brand-subtle py-1 pr-1 pl-3 text-xs font-medium text-ink-brand"
                                >
                                    {tag.name}
                                    <button
                                        type="button"
                                        onClick={() => remove(tag)}
                                        disabled={mutation.pending}
                                        className="inline-flex size-6 items-center justify-center rounded-full hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <AdminIcon name="close" className="size-3.5" />
                                        <span className="sr-only">Gỡ tag {tag.name}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : linkedSlugs !== null ? (
                        <p className="text-sm/[22px] text-ink-muted">Món này chưa có tag.</p>
                    ) : null}
                    {available.length > 0 ? (
                        <form
                            noValidate
                            onSubmit={add}
                            aria-label="Gắn thêm tag"
                            className="flex flex-col gap-3 sm:flex-row sm:items-start"
                        >
                            <SelectField
                                label="Thêm tag"
                                hideLabel
                                name="tagId"
                                size="sm"
                                placeholder="Chọn tag..."
                                options={available.map((tag) => ({ value: String(tag.id), label: tag.name }))}
                                value={choice}
                                onChange={(event) => {
                                    setChoice(event.target.value);
                                    setChoiceError(undefined);
                                }}
                                error={choiceError}
                                className="min-w-0 flex-1 sm:max-w-80"
                            />
                            <button
                                type="submit"
                                disabled={mutation.pending}
                                aria-busy={mutation.pending ? true : undefined}
                                className={adminButton('secondary', 'md', 'shrink-0')}
                            >
                                <AdminIcon name="plus" className="size-4" />
                                Thêm tag
                            </button>
                        </form>
                    ) : (
                        <p className="text-sm/[22px] text-ink-muted">Đã gắn tất cả tag hiện có.</p>
                    )}
                </>
            )}
            {mutation.error ? <Notice tone="error">{mutation.error}</Notice> : null}
            <p role="status" className="text-xs/4 font-medium text-ink-success empty:sr-only">
                {status}
            </p>
        </FormCard>
    );
}

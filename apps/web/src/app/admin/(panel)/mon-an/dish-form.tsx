// Dish create/edit form: POST a new dish or PATCH only changed fields, with client checks and API field errors
'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { TextArea, TextField } from '@/components/admin/fields';
import { FormActions } from '@/components/admin/form-actions';
import { changedFields, slugify, toNullable } from '@/components/admin/form-utils';
import { FormCard } from '@/components/admin/layout-blocks';
import { Notice } from '@/components/admin/notice';
import { useAdminMutation } from '@/components/admin/use-admin-mutation';
import type { AdminDish, AdminDishCreateBody, AdminDishResponse } from '@/lib/api/admin-types';
import {
    DISH_FIELD_MESSAGES,
    DISH_FIELDS,
    DISH_LIMITS,
    validateDish,
    type DishField,
    type DishFormErrors,
    type DishFormValues,
} from './dish-validation';

export type DishFormProps = { mode: 'create' } | { mode: 'edit'; dish: AdminDish };

function toBody(values: DishFormValues): Required<AdminDishCreateBody> {
    return {
        name: values.name.trim(),
        slug: values.slug.trim(),
        description: toNullable(values.description),
        originStory: toNullable(values.originStory),
    };
}

function fromDish(dish: AdminDish): Required<AdminDishCreateBody> {
    return { name: dish.name, slug: dish.slug, description: dish.description, originStory: dish.originStory };
}

export function DishForm(props: DishFormProps) {
    const router = useRouter();
    const editing = props.mode === 'edit';
    const initial = editing ? props.dish : null;
    const formRef = useRef<HTMLFormElement>(null);
    const [values, setValues] = useState<DishFormValues>({
        name: initial?.name ?? '',
        slug: initial?.slug ?? '',
        description: initial?.description ?? '',
        originStory: initial?.originStory ?? '',
    });
    const [saved, setSaved] = useState(initial ? fromDish(initial) : null);
    const [slugTouched, setSlugTouched] = useState(editing);
    const [errors, setErrors] = useState<DishFormErrors>({});
    const [notice, setNotice] = useState<{ tone: 'success' | 'info'; text: string } | null>(null);
    const mutation = useAdminMutation({ fieldMessages: DISH_FIELD_MESSAGES, refresh: editing });

    const update = (field: DishField, value: string) => {
        setValues((current) => {
            const next = { ...current, [field]: value };
            if (field === 'name' && !slugTouched) {
                next.slug = slugify(value, DISH_LIMITS.slug);
            }
            return next;
        });
        if (field === 'slug') {
            setSlugTouched(true);
        }
        setErrors((current) => ({ ...current, [field]: undefined }));
        setNotice(null);
    };

    const errorFor = (field: DishField): string | undefined => {
        if (errors[field]) {
            return errors[field];
        }
        if (field === 'slug' && mutation.status === 409) {
            return mutation.error ?? undefined;
        }
        return mutation.fieldErrors[field];
    };

    const focusField = (field: DishField) => {
        const element = formRef.current?.elements.namedItem(field);
        if (element instanceof HTMLElement) {
            element.focus();
        }
    };

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setNotice(null);
        mutation.reset();
        const found = validateDish(values);
        setErrors(found);
        const firstInvalid = DISH_FIELDS.find((field) => found[field]);
        if (firstInvalid) {
            focusField(firstInvalid);
            return;
        }
        const body = toBody(values);
        if (!saved) {
            const createBody: AdminDishCreateBody = { name: body.name, slug: body.slug };
            if (body.description !== null) {
                createBody.description = body.description;
            }
            if (body.originStory !== null) {
                createBody.originStory = body.originStory;
            }
            const result = await mutation.run<AdminDishResponse>('/admin/dishes', 'POST', createBody);
            if (result.ok) {
                router.push(`/admin/mon-an/${result.data.dish.id}?moi=1`);
            }
            return;
        }
        const changes = changedFields(saved, body);
        if (Object.keys(changes).length === 0) {
            setNotice({ tone: 'info', text: 'Chưa có thay đổi nào để lưu.' });
            return;
        }
        const id = initial?.id;
        const result = await mutation.run<AdminDishResponse>(`/admin/dishes/${id}`, 'PATCH', changes);
        if (result.ok) {
            setSaved(fromDish(result.data.dish));
            setNotice({ tone: 'success', text: 'Đã lưu thông tin món.' });
        }
    };

    const hasClientErrors = DISH_FIELDS.some((field) => errors[field]);

    return (
        <form ref={formRef} noValidate onSubmit={onSubmit} aria-label="Thông tin món">
            <FormCard title="Thông tin món" description="Các trường có dấu * là bắt buộc.">
                <div className="grid gap-5 md:grid-cols-2 md:gap-4">
                    <TextField
                        label="Tên món"
                        name="name"
                        required
                        maxLength={DISH_LIMITS.name}
                        autoComplete="off"
                        value={values.name}
                        onChange={(event) => update('name', event.target.value)}
                        error={errorFor('name')}
                    />
                    <TextField
                        label="Slug"
                        name="slug"
                        required
                        maxLength={DISH_LIMITS.slug}
                        autoComplete="off"
                        spellCheck={false}
                        value={values.slug}
                        onChange={(event) => update('slug', event.target.value)}
                        error={errorFor('slug')}
                        hint={
                            editing
                                ? 'Chữ thường, số và dấu gạch ngang. Đổi slug sẽ đổi đường dẫn công khai.'
                                : 'Chữ thường, số và dấu gạch ngang. Tự tạo từ tên món.'
                        }
                    />
                </div>
                <TextArea
                    label="Mô tả ngắn"
                    name="description"
                    rows={4}
                    maxLength={DISH_LIMITS.description}
                    showCount
                    value={values.description}
                    onChange={(event) => update('description', event.target.value)}
                    error={errorFor('description')}
                    hint="Tuỳ chọn. Hiện trên thẻ món. Văn bản thuần."
                />
                <TextArea
                    label="Câu chuyện món ăn"
                    name="originStory"
                    rows={4}
                    maxLength={DISH_LIMITS.originStory}
                    showCount
                    value={values.originStory}
                    onChange={(event) => update('originStory', event.target.value)}
                    error={errorFor('originStory')}
                    hint="Tuỳ chọn. Hiện trong trang chi tiết món."
                />
                {hasClientErrors ? <Notice tone="error">Vui lòng kiểm tra các trường được đánh dấu.</Notice> : null}
                {mutation.error ? <Notice tone="error">{mutation.error}</Notice> : null}
                {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
                <FormActions
                    pending={mutation.pending}
                    submitLabel={editing ? 'Lưu thay đổi' : 'Tạo món'}
                    pendingLabel={editing ? 'Đang lưu...' : 'Đang tạo...'}
                    cancelHref="/admin/mon-an"
                    cancelLabel={editing ? 'Về danh sách' : 'Huỷ'}
                />
            </FormCard>
        </form>
    );
}

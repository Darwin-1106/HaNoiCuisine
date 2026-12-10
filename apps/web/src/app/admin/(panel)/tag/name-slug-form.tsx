// Create or rename a name + slug entry (tags, seasons): auto slug on create, only changed fields on edit
'use client';

import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import { adminButton } from '@/components/admin/button';
import { TextField } from '@/components/admin/fields';
import { changedFields, isSlug, slugify } from '@/components/admin/form-utils';
import { FormCard } from '@/components/admin/layout-blocks';
import { Notice } from '@/components/admin/notice';
import { useAdminMutation } from '@/components/admin/use-admin-mutation';

export type NameSlugItem = { id: number; name: string; slug: string };

export type NameSlugFormProps = {
    endpoint: string;
    noun: string;
    nameMax: number;
    slugMax: number;
    namePlaceholder: string;
    slugPlaceholder: string;
    editing?: NameSlugItem | null;
    cancelHref: string;
    footnote?: string;
};

type Errors = { name?: string; slug?: string };

const SLUG_RULE = 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang.';
const SLUG_TAKEN = 'Slug đã được sử dụng.';

export function NameSlugForm({
    endpoint,
    noun,
    nameMax,
    slugMax,
    namePlaceholder,
    slugPlaceholder,
    editing = null,
    cancelHref,
    footnote,
}: NameSlugFormProps) {
    const [name, setName] = useState(editing?.name ?? '');
    const [slug, setSlug] = useState(editing?.slug ?? '');
    const [slugTouched, setSlugTouched] = useState(editing !== null);
    const [kept, setKept] = useState(editing);
    const editingKey = editing ? `${editing.id}|${editing.name}|${editing.slug}` : '';
    const [seenKey, setSeenKey] = useState(editingKey);
    if (editingKey !== seenKey) {
        setSeenKey(editingKey);
        if (editing) {
            setKept(editing);
        }
    }
    const current = editing ?? kept;
    const [errors, setErrors] = useState<Errors>({});
    const [notice, setNotice] = useState<string | null>(null);
    const [info, setInfo] = useState<string | null>(null);
    const fieldMessages = useMemo(
        () => ({ name: `Tên ${noun} cần từ 1 đến ${nameMax} ký tự.`, slug: SLUG_RULE }),
        [noun, nameMax],
    );
    const mutation = useAdminMutation({ fieldMessages });

    const clearFeedback = () => {
        setNotice(null);
        setInfo(null);
    };

    const onNameChange = (value: string) => {
        clearFeedback();
        setName(value);
        setErrors((current) => ({ ...current, name: undefined }));
        if (!slugTouched) {
            setSlug(slugify(value, slugMax));
            setErrors((current) => ({ ...current, slug: undefined }));
        }
    };

    const onSlugChange = (value: string) => {
        clearFeedback();
        setSlug(value);
        setSlugTouched(true);
        setErrors((current) => ({ ...current, slug: undefined }));
    };

    const validate = (values: { name: string; slug: string }): Errors => {
        const found: Errors = {};
        if (!values.name) {
            found.name = `Nhập tên ${noun}.`;
        } else if (values.name.length > nameMax) {
            found.name = `Tên ${noun} tối đa ${nameMax} ký tự.`;
        }
        if (!values.slug) {
            found.slug = 'Nhập slug.';
        } else if (values.slug.length > slugMax) {
            found.slug = `Slug tối đa ${slugMax} ký tự.`;
        } else if (!isSlug(values.slug, slugMax)) {
            found.slug = SLUG_RULE;
        }
        return found;
    };

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        clearFeedback();
        const values = { name: name.trim(), slug: slug.trim() };
        const found = validate(values);
        setErrors(found);
        if (found.name || found.slug) {
            return;
        }
        if (current) {
            const body = changedFields({ name: current.name, slug: current.slug }, values);
            if (Object.keys(body).length === 0) {
                setInfo('Chưa có thay đổi nào để lưu.');
                return;
            }
            const result = await mutation.run(`${endpoint}/${current.id}`, 'PATCH', body);
            if (result.ok) {
                setName(values.name);
                setSlug(values.slug);
                setKept({ id: current.id, name: values.name, slug: values.slug });
                setNotice(`Đã lưu ${noun} “${values.name}”.`);
            } else if (result.status === 409) {
                setErrors({ slug: SLUG_TAKEN });
            }
            return;
        }
        const result = await mutation.run(endpoint, 'POST', values);
        if (result.ok) {
            setName('');
            setSlug('');
            setSlugTouched(false);
            setNotice(`Đã thêm ${noun} “${values.name}”.`);
        } else if (result.status === 409) {
            setErrors({ slug: SLUG_TAKEN });
        }
    };

    const nameError = errors.name ?? mutation.fieldErrors.name;
    const slugError = errors.slug ?? mutation.fieldErrors.slug;

    return (
        <FormCard
            title={current ? `Sửa ${noun}` : `Thêm ${noun}`}
            description={current ? `Đang sửa “${current.name}”.` : undefined}
            className="w-full lg:w-[392px] lg:shrink-0"
        >
            <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4" aria-busy={mutation.pending}>
                {notice ? <Notice tone="success">{notice}</Notice> : null}
                {info ? <Notice tone="info">{info}</Notice> : null}
                {mutation.error ? <Notice tone="error">{mutation.error}</Notice> : null}
                <TextField
                    label={`Tên ${noun}`}
                    name="name"
                    required
                    value={name}
                    onChange={(event) => onNameChange(event.target.value)}
                    placeholder={namePlaceholder}
                    maxLength={nameMax}
                    autoComplete="off"
                    error={nameError}
                />
                <TextField
                    label="Slug"
                    name="slug"
                    required
                    value={slug}
                    onChange={(event) => onSlugChange(event.target.value)}
                    placeholder={slugPlaceholder}
                    maxLength={slugMax}
                    autoComplete="off"
                    spellCheck={false}
                    hint={current ? 'Đổi slug sẽ đổi đường dẫn công khai.' : 'Tự tạo từ tên, có thể sửa.'}
                    error={slugError}
                />
                <div className="flex flex-col gap-2.5">
                    <button
                        type="submit"
                        disabled={mutation.pending}
                        className={adminButton('primary', 'md', 'w-full')}
                    >
                        {mutation.pending ? 'Đang lưu...' : current ? 'Lưu thay đổi' : 'Lưu'}
                    </button>
                    {current ? (
                        <Link href={cancelHref} className={adminButton('secondary', 'md', 'w-full')}>
                            Huỷ sửa
                        </Link>
                    ) : null}
                </div>
                {footnote ? <p className="text-xs/4 font-medium text-ink-muted">{footnote}</p> : null}
            </form>
        </FormCard>
    );
}

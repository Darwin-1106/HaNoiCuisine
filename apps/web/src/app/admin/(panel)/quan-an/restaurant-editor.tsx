// Restaurant create/edit form: validated fields, POST then go to the edit page, or PATCH only the changed fields
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { adminButton } from '@/components/admin/button';
import { NumberField, SelectField, TextArea, TextField } from '@/components/admin/fields';
import { slugify } from '@/components/admin/form-utils';
import { EditLayout, FormCard } from '@/components/admin/layout-blocks';
import { Notice } from '@/components/admin/notice';
import { useAdminMutation } from '@/components/admin/use-admin-mutation';
import type { AdminDistrict, AdminRestaurant, AdminRestaurantResponse } from '@/lib/api/admin-types';
import {
    EMPTY_VALUES,
    FIELD_MESSAGES,
    LIMITS,
    toBody,
    toFormValues,
    updateBody,
    validateRestaurant,
    type RestaurantField,
    type RestaurantFieldErrors,
    type RestaurantFormValues,
} from './restaurant-form-utils';
import { SignInAgainLink } from './sign-in-link';

export type RestaurantEditorProps = {
    restaurant?: AdminRestaurant;
    districts: AdminDistrict[];
    side?: ReactNode;
    children?: ReactNode;
};

const DISTRICT_MISSING = 'Quận không tồn tại';

export function RestaurantEditor({ restaurant, districts, side, children }: RestaurantEditorProps) {
    const editing = restaurant !== undefined;
    const formId = useId();
    const router = useRouter();
    const [values, setValues] = useState<RestaurantFormValues>(() =>
        restaurant ? toFormValues(restaurant) : EMPTY_VALUES,
    );
    const [baseline, setBaseline] = useState(() => (restaurant ? toBody(restaurant) : null));
    const [slugTouched, setSlugTouched] = useState(editing);
    const [clientErrors, setClientErrors] = useState<RestaurantFieldErrors>({});
    const [notice, setNotice] = useState<{ tone: 'success' | 'info'; text: string } | null>(null);
    const mutation = useAdminMutation({ fieldMessages: FIELD_MESSAGES, refresh: editing });

    const apiErrors: RestaurantFieldErrors = { ...mutation.fieldErrors };
    if (mutation.status === 409 && mutation.error) {
        apiErrors.slug = mutation.error;
    }
    if (mutation.error === DISTRICT_MISSING) {
        apiErrors.districtId = DISTRICT_MISSING;
    }
    const errors: RestaurantFieldErrors = { ...apiErrors, ...clientErrors };

    const update = (field: RestaurantField, value: string) => {
        setValues((current) => {
            const next = { ...current, [field]: value };
            if (field === 'name' && !slugTouched) {
                next.slug = slugify(value, LIMITS.slug);
            }
            return next;
        });
        setClientErrors((current) => {
            const next = { ...current };
            delete next[field];
            if (field === 'name' && !slugTouched) {
                delete next.slug;
            }
            return next;
        });
        setNotice(null);
    };

    const fieldProps = (field: RestaurantField) => ({
        name: field,
        value: values[field],
        error: errors[field],
        onChange: (event: { target: { value: string } }) => update(field, event.target.value),
    });

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setNotice(null);
        mutation.reset();
        const validation = validateRestaurant(
            values,
            districts.map((district) => district.id),
        );
        if (!validation.ok) {
            setClientErrors(validation.errors);
            return;
        }
        setClientErrors({});
        if (!editing || !baseline) {
            const result = await mutation.run<AdminRestaurantResponse>('/admin/restaurants', 'POST', validation.body);
            if (result.ok) {
                router.push(`/admin/quan-an/${result.data.restaurant.id}?moi=1`);
            }
            return;
        }
        const changes = updateBody(baseline, validation.body);
        if (Object.keys(changes).length === 0) {
            setNotice({ tone: 'info', text: 'Chưa có thay đổi nào để lưu.' });
            return;
        }
        const result = await mutation.run<AdminRestaurantResponse>(
            `/admin/restaurants/${restaurant.id}`,
            'PATCH',
            changes,
        );
        if (result.ok) {
            setBaseline(toBody(result.data.restaurant));
            setValues(toFormValues(result.data.restaurant));
            setNotice({ tone: 'success', text: 'Đã lưu thay đổi.' });
        }
    };

    const hasClientErrors = Object.keys(clientErrors).length > 0;

    const main = (
        <>
            <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-5" aria-label="Thông tin quán">
                {hasClientErrors ? <Notice tone="error">Kiểm tra lại các trường được đánh dấu.</Notice> : null}
                {mutation.error ? (
                    <Notice tone="error">
                        {mutation.error} {mutation.status === 401 ? <SignInAgainLink /> : null}
                    </Notice>
                ) : null}
                {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
                <FormCard title="Thông tin cơ bản">
                    <div className="grid gap-5 md:grid-cols-2">
                        <TextField
                            {...fieldProps('name')}
                            label="Tên quán"
                            required
                            maxLength={LIMITS.name}
                            autoComplete="off"
                        />
                        <TextField
                            {...fieldProps('slug')}
                            onChange={(event) => {
                                setSlugTouched(true);
                                update('slug', event.target.value);
                            }}
                            label="Slug"
                            required
                            maxLength={LIMITS.slug}
                            autoComplete="off"
                            spellCheck={false}
                            hint="Chỉ chữ thường, số và dấu gạch ngang; dùng trong đường dẫn."
                        />
                        <SelectField
                            {...fieldProps('districtId')}
                            label="Quận"
                            required
                            placeholder="Chọn quận"
                            options={districts.map((district) => ({
                                value: String(district.id),
                                label: district.name,
                            }))}
                        />
                        <TextField
                            {...fieldProps('address')}
                            label="Địa chỉ"
                            required
                            maxLength={LIMITS.address}
                            autoComplete="off"
                        />
                    </div>
                </FormCard>
                <FormCard title="Giá, giờ mở cửa và liên hệ">
                    <div className="grid gap-5 md:grid-cols-2">
                        <NumberField {...fieldProps('priceMin')} label="Giá thấp nhất (đ)" min={0} max={LIMITS.price} />
                        <NumberField
                            {...fieldProps('priceMax')}
                            label="Giá cao nhất (đ)"
                            min={0}
                            max={LIMITS.price}
                            hint="Nhập cả hai mức giá hoặc để trống cả hai."
                        />
                        <TextField
                            {...fieldProps('openHours')}
                            label="Giờ mở cửa"
                            maxLength={LIMITS.openHours}
                            placeholder="Ví dụ: 06:00 - 21:00"
                        />
                        <TextField
                            {...fieldProps('phone')}
                            label="Điện thoại"
                            type="tel"
                            maxLength={LIMITS.phone}
                            placeholder="Để trống nếu không có"
                        />
                    </div>
                </FormCard>
                <FormCard title="Mô tả">
                    <TextArea
                        {...fieldProps('description')}
                        label="Mô tả quán"
                        hideLabel
                        rows={6}
                        maxLength={LIMITS.description}
                        showCount
                        hint="Văn bản thuần, không nhận HTML."
                    />
                </FormCard>
            </form>
            {children}
        </>
    );

    const sideColumn = (
        <>
            {side}
            <div className="flex flex-col gap-2.5">
                <button
                    type="submit"
                    form={formId}
                    disabled={mutation.pending}
                    aria-busy={mutation.pending ? true : undefined}
                    className={adminButton('primary', 'lg', 'w-full')}
                >
                    {mutation.pending ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Tạo quán'}
                </button>
                <Link href="/admin/quan-an" className={adminButton('secondary', 'lg', 'w-full')}>
                    {editing ? 'Về danh sách' : 'Huỷ'}
                </Link>
            </div>
        </>
    );

    return <EditLayout main={main} side={sideColumn} />;
}

// Itinerary create/edit form: info fields, stops editor, live preview and pre-save check, saved through the admin API
'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { TextArea, TextField } from '@/components/admin/fields';
import { FormActions } from '@/components/admin/form-actions';
import { slugify } from '@/components/admin/form-utils';
import { EditLayout, FormCard } from '@/components/admin/layout-blocks';
import { Notice } from '@/components/admin/notice';
import { useAdminMutation } from '@/components/admin/use-admin-mutation';
import type { AdminItineraryResponse } from '@/lib/api/admin-types';
import {
    DESCRIPTION_MAX,
    draftFromDetail,
    invalidStopNumbers,
    invalidStopsMessage,
    SLOT_SHORT,
    SLUG_MAX,
    TITLE_MAX,
    toCreateBody,
    toUpdateBody,
    validateInfo,
    type ItineraryDraft,
    type ItineraryFieldErrors,
    type ItineraryOption,
} from './itinerary-model';
import { StopsEditor } from './stops-editor';

export type ItineraryFormProps = {
    mode: 'create' | 'edit';
    itineraryId?: number;
    initial: ItineraryDraft;
    restaurants: ItineraryOption[];
    dishes: ItineraryOption[];
    created?: boolean;
};

const FIELD_MESSAGES: Record<string, string> = {
    title: `Tiêu đề cần từ 1 đến ${TITLE_MAX} ký tự.`,
    slug: 'Slug không hợp lệ.',
    description: `Mô tả tối đa ${DESCRIPTION_MAX.toLocaleString('vi-VN')} ký tự.`,
    stops: 'Có điểm dừng chưa hợp lệ.',
};

const SLUG_TAKEN = 'Slug đã được sử dụng.';
const NO_CHANGES = 'Chưa có thay đổi nào để lưu.';

function labelOf(options: ItineraryOption[], value: string): string | undefined {
    return value ? options.find((option) => option.value === value)?.label : undefined;
}

export function ItineraryForm({ mode, itineraryId, initial, restaurants, dishes, created }: ItineraryFormProps) {
    const router = useRouter();
    const pathname = usePathname();
    const isCreate = mode === 'create';
    const mutation = useAdminMutation({ fieldMessages: FIELD_MESSAGES, refresh: !isCreate });
    const [draft, setDraft] = useState(initial);
    const [baseline, setBaseline] = useState(initial);
    const [slugTouched, setSlugTouched] = useState(!isCreate);
    const [submitted, setSubmitted] = useState(false);
    const [notice, setNotice] = useState<{ tone: 'success' | 'info'; text: string } | null>(
        created ? { tone: 'success', text: 'Đã tạo lộ trình. Bạn có thể tiếp tục chỉnh sửa.' } : null,
    );
    const [navigating, setNavigating] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);

    const clientErrors: ItineraryFieldErrors = submitted ? validateInfo(draft) : {};
    const serverErrors = mutation.fieldErrors;
    const errors: ItineraryFieldErrors = {
        title: serverErrors.title ?? clientErrors.title,
        slug: mutation.status === 409 ? SLUG_TAKEN : (serverErrors.slug ?? clientErrors.slug),
        description: serverErrors.description ?? clientErrors.description,
    };
    const invalidNumbers = invalidStopNumbers(draft.stops);
    const stopsMessage = invalidStopsMessage(invalidNumbers);
    const busy = mutation.pending || navigating;

    const change = (patch: Partial<ItineraryDraft>) => {
        setNotice(null);
        if (mutation.error || Object.keys(serverErrors).length > 0) {
            mutation.reset();
        }
        setDraft((current) => ({ ...current, ...patch }));
    };

    const changeTitle = (title: string) => {
        change(slugTouched ? { title } : { title, slug: slugify(title, SLUG_MAX) });
    };

    const focusFirstError = (found: ItineraryFieldErrors) => {
        const name = found.title ? 'title' : found.slug ? 'slug' : found.description ? 'description' : null;
        if (name) {
            formRef.current?.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
        }
    };

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setNotice(null);
        const found = validateInfo(draft);
        if (Object.keys(found).length > 0) {
            setSubmitted(true);
            focusFirstError(found);
            return;
        }
        if (invalidNumbers.length > 0 || busy) {
            return;
        }
        if (isCreate) {
            const result = await mutation.run<AdminItineraryResponse>(
                '/admin/itineraries',
                'POST',
                toCreateBody(draft),
            );
            if (result.ok) {
                setNavigating(true);
                router.push(`/admin/lo-trinh/${result.data.itinerary.id}?da-tao=1`);
            }
            return;
        }
        const body = toUpdateBody(baseline, draft);
        if (Object.keys(body).length === 0) {
            setNotice({ tone: 'info', text: NO_CHANGES });
            return;
        }
        const result = await mutation.run<AdminItineraryResponse>(`/admin/itineraries/${itineraryId}`, 'PATCH', body);
        if (result.ok) {
            const saved = draftFromDetail(result.data.itinerary);
            setBaseline(saved);
            setDraft(saved);
            setSubmitted(false);
            setNotice({ tone: 'success', text: 'Đã lưu thay đổi.' });
        }
    };

    const main = (
        <>
            <FormCard title="Thông tin lộ trình">
                <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                        label="Tiêu đề"
                        name="title"
                        required
                        maxLength={TITLE_MAX}
                        value={draft.title}
                        error={errors.title}
                        onChange={(event) => changeTitle(event.target.value)}
                    />
                    <TextField
                        label="Slug"
                        name="slug"
                        required
                        maxLength={SLUG_MAX}
                        autoComplete="off"
                        spellCheck={false}
                        value={draft.slug}
                        error={errors.slug}
                        hint={draft.slug ? `/lo-trinh/${draft.slug}` : 'Tự tạo từ tiêu đề, có thể sửa.'}
                        onChange={(event) => {
                            setSlugTouched(true);
                            change({ slug: event.target.value.trim() });
                        }}
                    />
                </div>
                <TextArea
                    label="Mô tả"
                    name="description"
                    rows={3}
                    maxLength={DESCRIPTION_MAX}
                    value={draft.description}
                    error={errors.description}
                    onChange={(event) => change({ description: event.target.value })}
                />
            </FormCard>
            <FormCard
                title="Điểm dừng"
                description="Dùng nút mũi tên để đổi thứ tự (số thứ tự do hệ thống gán theo vị trí). Mỗi điểm cần chọn quán hoặc món."
            >
                {serverErrors.stops ? <Notice tone="error">{serverErrors.stops}</Notice> : null}
                <StopsEditor
                    stops={draft.stops}
                    onChange={(stops) => change({ stops })}
                    restaurants={restaurants}
                    dishes={dishes}
                    disabled={busy}
                />
            </FormCard>
        </>
    );

    const side = (
        <>
            <FormCard title="Xem trước">
                {draft.stops.length === 0 ? (
                    <p className="text-sm/[22px] text-ink-muted">Chưa có điểm dừng nào.</p>
                ) : (
                    <ol aria-label="Xem trước điểm dừng" className="flex flex-col gap-3">
                        {draft.stops.map((stop, index) => {
                            const name = labelOf(restaurants, stop.restaurantId) ?? labelOf(dishes, stop.dishId);
                            return (
                                <li key={stop.key} className="flex items-center gap-2.5 text-sm/[22px]">
                                    <span className="sr-only">Điểm {index + 1}:</span>
                                    <span className="shrink-0 rounded-full bg-accent-subtle px-3 py-1 text-xs/4 font-medium text-ink-brand">
                                        {SLOT_SHORT[stop.timeSlot]}
                                        {stop.startTime ? ` ${stop.startTime}` : ''}
                                    </span>
                                    {name ? (
                                        <span className="min-w-0 truncate text-ink">{name}</span>
                                    ) : (
                                        <span className="font-medium text-ink-brand">Chưa chọn</span>
                                    )}
                                </li>
                            );
                        })}
                    </ol>
                )}
            </FormCard>
            <FormCard title="Kiểm tra trước khi lưu">
                <div aria-live="polite">
                    {stopsMessage ? (
                        <p
                            id="stops-check"
                            className="rounded-[10px] bg-brand-subtle px-3 py-2.5 text-xs/4 font-medium text-ink-brand"
                        >
                            {stopsMessage}
                        </p>
                    ) : (
                        <p className="rounded-[10px] bg-success-subtle px-3 py-2.5 text-xs/4 font-medium text-ink-success">
                            {draft.stops.length === 0
                                ? 'Chưa có điểm dừng. Bạn vẫn có thể lưu và thêm sau.'
                                : 'Mọi điểm dừng đều hợp lệ.'}
                        </p>
                    )}
                </div>
            </FormCard>
            {mutation.error ? (
                <Notice tone="error">
                    {mutation.error}
                    {mutation.status === 401 ? (
                        <>
                            {' '}
                            <a
                                href={`/admin/dang-nhap?next=${encodeURIComponent(pathname)}`}
                                className="font-semibold underline"
                            >
                                Đăng nhập lại
                            </a>
                        </>
                    ) : null}
                </Notice>
            ) : null}
            {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
            <FormActions
                layout="stack"
                pending={busy}
                submitLabel={isCreate ? 'Tạo lộ trình' : 'Lưu thay đổi'}
                pendingLabel={isCreate ? 'Đang tạo...' : 'Đang lưu...'}
                cancelHref="/admin/lo-trinh"
                disabled={invalidNumbers.length > 0}
            />
        </>
    );

    return (
        <form ref={formRef} noValidate onSubmit={onSubmit} aria-describedby={stopsMessage ? 'stops-check' : undefined}>
            <EditLayout main={main} side={side} />
        </form>
    );
}

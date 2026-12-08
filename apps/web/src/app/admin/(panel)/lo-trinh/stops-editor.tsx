// Ordered itinerary stops editor: time slot, optional start time, restaurant, dish and note per row, add/remove/reorder
'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { iconButtonClass } from '@/components/admin/button';
import { SelectField, TextField } from '@/components/admin/fields';
import { AdminIcon } from '@/components/admin/icons';
import {
    emptyStop,
    moveItem,
    NOTE_MAX,
    SLOT_LONG,
    STOPS_MAX,
    TIME_SLOTS,
    validateStop,
    type ItineraryOption,
    type StopDraft,
} from './itinerary-model';

export type StopsEditorProps = {
    stops: StopDraft[];
    onChange: (stops: StopDraft[]) => void;
    restaurants: ItineraryOption[];
    dishes: ItineraryOption[];
    disabled?: boolean;
};

const slotOptions = TIME_SLOTS.map((slot) => ({ value: slot, label: SLOT_LONG[slot] }));

export function StopsEditor({ stops, onChange, restaurants, dishes, disabled }: StopsEditorProps) {
    const [announcement, setAnnouncement] = useState('');
    const focusTarget = useRef<{ key: string; control: string } | null>(null);
    const listRef = useRef<HTMLOListElement>(null);
    const addRef = useRef<HTMLButtonElement>(null);
    const full = stops.length >= STOPS_MAX;

    useEffect(() => {
        const pending = focusTarget.current;
        if (!pending) {
            return;
        }
        focusTarget.current = null;
        const target = listRef.current?.querySelector<HTMLElement>(
            `[data-stop="${pending.key}"] [data-control="${pending.control}"]`,
        );
        if (target && !(target as HTMLButtonElement).disabled) {
            target.focus();
        } else {
            listRef.current?.querySelector<HTMLElement>(`[data-stop="${pending.key}"] select`)?.focus();
        }
    });

    const update = (index: number, patch: Partial<StopDraft>) => {
        onChange(stops.map((stop, position) => (position === index ? { ...stop, ...patch } : stop)));
    };

    const add = () => {
        if (full) {
            return;
        }
        const last = stops[stops.length - 1];
        const stop = emptyStop(last ? last.timeSlot : 'MORNING');
        onChange([...stops, stop]);
        setAnnouncement(`Đã thêm điểm dừng ${stops.length + 1}.`);
        focusTarget.current = { key: stop.key, control: 'slot' };
    };

    const remove = (index: number) => {
        onChange(stops.filter((_, position) => position !== index));
        setAnnouncement(`Đã xoá điểm dừng ${index + 1}.`);
        addRef.current?.focus();
    };

    const move = (index: number, to: number) => {
        const stop = stops[index];
        onChange(moveItem(stops, index, to));
        setAnnouncement(`Đã chuyển điểm dừng sang vị trí ${to + 1}.`);
        focusTarget.current = { key: stop.key, control: to < index ? 'up' : 'down' };
    };

    return (
        <div className="flex flex-col gap-3">
            {stops.length === 0 ? (
                <p className="rounded-xl border border-line bg-page px-4 py-5 text-center text-sm/[22px] text-ink-muted">
                    Chưa có điểm dừng nào.
                </p>
            ) : (
                <ol ref={listRef} className="flex flex-col gap-3">
                    {stops.map((stop, index) => {
                        const number = index + 1;
                        const errors = validateStop(stop);
                        const placeErrorId = `${stop.key}-place-error`;
                        return (
                            <li key={stop.key} data-stop={stop.key}>
                                <fieldset
                                    disabled={disabled}
                                    aria-describedby={errors.place ? placeErrorId : undefined}
                                    className={`flex gap-3 rounded-xl p-3.5 ${
                                        errors.place || errors.startTime || errors.note
                                            ? 'border-[1.5px] border-line-brand bg-brand-subtle'
                                            : 'border border-line bg-page'
                                    }`}
                                >
                                    <legend className="sr-only">Điểm dừng {number}</legend>
                                    <div className="flex flex-col items-center gap-2">
                                        <span
                                            aria-hidden="true"
                                            className="flex size-8 items-center justify-center rounded-full bg-brand text-sm font-semibold text-ink-inverse"
                                        >
                                            {number}
                                        </span>
                                        <button
                                            type="button"
                                            data-control="up"
                                            onClick={() => move(index, index - 1)}
                                            disabled={index === 0}
                                            aria-label={`Đưa điểm dừng ${number} lên`}
                                            className={iconButtonClass}
                                        >
                                            <ArrowUp aria-hidden="true" className="size-4" />
                                        </button>
                                        <button
                                            type="button"
                                            data-control="down"
                                            onClick={() => move(index, index + 1)}
                                            disabled={index === stops.length - 1}
                                            aria-label={`Đưa điểm dừng ${number} xuống`}
                                            className={iconButtonClass}
                                        >
                                            <ArrowDown aria-hidden="true" className="size-4" />
                                        </button>
                                    </div>
                                    <div className="flex min-w-0 flex-1 flex-col gap-3">
                                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_96px_minmax(0,1.3fr)_minmax(0,1.3fr)]">
                                            <SelectField
                                                label="Buổi"
                                                name={`stops.${index}.timeSlot`}
                                                size="sm"
                                                required
                                                options={slotOptions}
                                                value={stop.timeSlot}
                                                data-control="slot"
                                                onChange={(event) =>
                                                    update(index, {
                                                        timeSlot: event.target.value as StopDraft['timeSlot'],
                                                    })
                                                }
                                            />
                                            <TextField
                                                label="Giờ"
                                                name={`stops.${index}.startTime`}
                                                size="sm"
                                                inputMode="numeric"
                                                autoComplete="off"
                                                placeholder="07:30"
                                                maxLength={5}
                                                value={stop.startTime}
                                                error={errors.startTime}
                                                onChange={(event) =>
                                                    update(index, { startTime: event.target.value.trim() })
                                                }
                                            />
                                            <SelectField
                                                label="Quán"
                                                name={`stops.${index}.restaurantId`}
                                                size="sm"
                                                placeholder="— Chọn quán —"
                                                options={restaurants}
                                                value={stop.restaurantId}
                                                onChange={(event) =>
                                                    update(index, { restaurantId: event.target.value })
                                                }
                                            />
                                            <SelectField
                                                label="Món"
                                                name={`stops.${index}.dishId`}
                                                size="sm"
                                                placeholder="— Chọn món —"
                                                options={dishes}
                                                value={stop.dishId}
                                                onChange={(event) => update(index, { dishId: event.target.value })}
                                            />
                                        </div>
                                        <TextField
                                            label={`Ghi chú (tối đa ${NOTE_MAX} ký tự)`}
                                            name={`stops.${index}.note`}
                                            size="sm"
                                            placeholder="Mẹo nhỏ cho điểm dừng này..."
                                            maxLength={NOTE_MAX}
                                            value={stop.note}
                                            error={errors.note}
                                            onChange={(event) => update(index, { note: event.target.value })}
                                        />
                                        {errors.place ? (
                                            <p id={placeErrorId} className="text-xs/4 font-medium text-ink-brand">
                                                {errors.place}
                                            </p>
                                        ) : null}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => remove(index)}
                                        aria-label={`Xoá điểm dừng ${number}`}
                                        className={iconButtonClass}
                                    >
                                        <AdminIcon name="trash" className="size-[18px]" />
                                    </button>
                                </fieldset>
                            </li>
                        );
                    })}
                </ol>
            )}
            <button
                ref={addRef}
                type="button"
                onClick={add}
                disabled={disabled || full}
                aria-describedby="stops-count"
                className="inline-flex min-h-[47px] w-full items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-dashed border-line-strong text-sm font-semibold text-ink-brand transition-colors hover:bg-brand-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
            >
                <AdminIcon name="plus" className="size-4" />
                Thêm điểm dừng
            </button>
            <p id="stops-count" className="text-xs/4 font-medium text-ink-muted">
                {stops.length} / {STOPS_MAX} điểm dừng{full ? ' · đã đạt tối đa' : ''}
            </p>
            <p role="status" className="sr-only">
                {announcement}
            </p>
        </div>
    );
}

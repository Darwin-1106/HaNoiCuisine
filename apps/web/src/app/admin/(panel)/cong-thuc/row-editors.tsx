// Ingredient and step list editors: add, remove and keyboard-friendly move up/down, one labelled field per value
'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';
import { iconButtonClass } from '@/components/admin/button';
import { TextArea, TextField } from '@/components/admin/fields';
import { AdminIcon } from '@/components/admin/icons';
import {
    RECIPE_LIMITS,
    ingredientFieldKey,
    stepFieldKey,
    type IngredientRow,
    type RecipeErrors,
    type StepRow,
} from './recipe-values';

export type RowAction = { kind: 'move'; index: number; offset: -1 | 1 } | { kind: 'remove'; index: number };

const addButtonClass =
    'inline-flex min-h-[47px] w-full items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-dashed border-line-strong text-sm font-semibold text-ink-brand transition-colors hover:bg-brand-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50';

function RowButtons({
    index,
    count,
    noun,
    rowKey,
    prefix,
    onAction,
}: {
    index: number;
    count: number;
    noun: string;
    rowKey: string;
    prefix: string;
    onAction: (action: RowAction) => void;
}) {
    return (
        <div className="flex shrink-0 gap-2">
            <button
                type="button"
                data-focus={`${prefix}-up-${rowKey}`}
                disabled={index === 0}
                onClick={() => onAction({ kind: 'move', index, offset: -1 })}
                className={iconButtonClass}
            >
                <ArrowUp aria-hidden="true" className="size-[18px]" />
                <span className="sr-only">
                    Chuyển {noun} {index + 1} lên
                </span>
            </button>
            <button
                type="button"
                data-focus={`${prefix}-down-${rowKey}`}
                disabled={index === count - 1}
                onClick={() => onAction({ kind: 'move', index, offset: 1 })}
                className={iconButtonClass}
            >
                <ArrowDown aria-hidden="true" className="size-[18px]" />
                <span className="sr-only">
                    Chuyển {noun} {index + 1} xuống
                </span>
            </button>
            <button type="button" onClick={() => onAction({ kind: 'remove', index })} className={iconButtonClass}>
                <AdminIcon name="trash" className="size-[18px]" />
                <span className="sr-only">
                    Xoá {noun} {index + 1}
                </span>
            </button>
        </div>
    );
}

function ListError({ message }: { message?: string }) {
    return message ? <p className="text-xs/4 font-medium text-ink-brand">{message}</p> : null;
}

export function IngredientEditor({
    rows,
    errors,
    listError,
    onChange,
    onAction,
    onAdd,
}: {
    rows: IngredientRow[];
    errors: RecipeErrors;
    listError?: string;
    onChange: (index: number, field: 'name' | 'quantity' | 'unit', value: string) => void;
    onAction: (action: RowAction) => void;
    onAdd: () => void;
}) {
    const full = rows.length >= RECIPE_LIMITS.ingredients;
    return (
        <div className="flex flex-col gap-3">
            <ListError message={listError} />
            {rows.length === 0 ? (
                <p className="text-sm/[22px] text-ink-muted">Chưa có nguyên liệu nào.</p>
            ) : (
                <>
                    <div
                        aria-hidden="true"
                        className="hidden grid-cols-[2rem_minmax(0,1fr)_7rem_7rem_8.25rem] gap-3 text-eyebrow font-medium text-ink-muted uppercase sm:grid"
                    >
                        <span />
                        <span>Tên nguyên liệu</span>
                        <span>Số lượng</span>
                        <span>Đơn vị</span>
                        <span />
                    </div>
                    <ol className="flex flex-col gap-3">
                        {rows.map((row, index) => (
                            <li key={row.key}>
                                <fieldset className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border border-line p-3 sm:grid-cols-[2rem_minmax(0,1fr)_7rem_7rem_8.25rem] sm:items-start sm:border-0 sm:p-0">
                                    <legend className="mb-2 text-xs/4 font-semibold text-ink sm:sr-only">
                                        Nguyên liệu {index + 1}
                                    </legend>
                                    <span
                                        aria-hidden="true"
                                        className="hidden h-11 items-center justify-center text-sm font-semibold text-ink-muted sm:flex"
                                    >
                                        {index + 1}
                                    </span>
                                    <TextField
                                        size="sm"
                                        label="Tên nguyên liệu"
                                        name={`ingredients.${index}.name`}
                                        required
                                        data-focus={`ingredient-name-${row.key}`}
                                        value={row.name}
                                        maxLength={RECIPE_LIMITS.ingredientName}
                                        error={errors[ingredientFieldKey(row.key, 'name')]}
                                        onChange={(event) => onChange(index, 'name', event.target.value)}
                                        className="col-span-2 sm:col-span-1 sm:[&>label]:sr-only"
                                    />
                                    <TextField
                                        size="sm"
                                        label="Số lượng"
                                        name={`ingredients.${index}.quantity`}
                                        value={row.quantity}
                                        maxLength={RECIPE_LIMITS.ingredientShort}
                                        error={errors[ingredientFieldKey(row.key, 'quantity')]}
                                        onChange={(event) => onChange(index, 'quantity', event.target.value)}
                                        className="sm:[&>label]:sr-only"
                                    />
                                    <TextField
                                        size="sm"
                                        label="Đơn vị"
                                        name={`ingredients.${index}.unit`}
                                        value={row.unit}
                                        maxLength={RECIPE_LIMITS.ingredientShort}
                                        error={errors[ingredientFieldKey(row.key, 'unit')]}
                                        onChange={(event) => onChange(index, 'unit', event.target.value)}
                                        className="sm:[&>label]:sr-only"
                                    />
                                    <div className="col-span-2 flex justify-end sm:col-span-1 sm:pt-1">
                                        <RowButtons
                                            index={index}
                                            count={rows.length}
                                            noun="nguyên liệu"
                                            rowKey={row.key}
                                            prefix="ingredient"
                                            onAction={onAction}
                                        />
                                    </div>
                                </fieldset>
                            </li>
                        ))}
                    </ol>
                </>
            )}
            <button
                type="button"
                data-focus="ingredient-add"
                onClick={onAdd}
                disabled={full}
                className={addButtonClass}
            >
                <AdminIcon name="plus" className="size-4" />
                Thêm nguyên liệu
            </button>
            {full ? <p className="text-xs/4 font-medium text-ink-muted">Đã đạt tối đa 100 nguyên liệu.</p> : null}
        </div>
    );
}

export function StepEditor({
    rows,
    errors,
    listError,
    onChange,
    onAction,
    onAdd,
}: {
    rows: StepRow[];
    errors: RecipeErrors;
    listError?: string;
    onChange: (index: number, value: string) => void;
    onAction: (action: RowAction) => void;
    onAdd: () => void;
}) {
    const full = rows.length >= RECIPE_LIMITS.steps;
    return (
        <div className="flex flex-col gap-3">
            <ListError message={listError} />
            {rows.length === 0 ? <p className="text-sm/[22px] text-ink-muted">Chưa có bước nào.</p> : null}
            <ol className="flex flex-col gap-4">
                {rows.map((row, index) => (
                    <li key={row.key} className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
                        <span
                            aria-hidden="true"
                            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-sm font-semibold text-ink-brand sm:mt-1.5"
                        >
                            {index + 1}
                        </span>
                        <TextArea
                            size="sm"
                            label={`Bước ${index + 1}`}
                            hideLabel
                            name={`steps.${index}`}
                            required
                            rows={3}
                            data-focus={`step-text-${row.key}`}
                            value={row.text}
                            maxLength={RECIPE_LIMITS.stepLength}
                            error={errors[stepFieldKey(row.key)]}
                            onChange={(event) => onChange(index, event.target.value)}
                            className="min-w-0 flex-1"
                        />
                        <div className="flex justify-end sm:pt-1">
                            <RowButtons
                                index={index}
                                count={rows.length}
                                noun="bước"
                                rowKey={row.key}
                                prefix="step"
                                onAction={onAction}
                            />
                        </div>
                    </li>
                ))}
            </ol>
            <button type="button" data-focus="step-add" onClick={onAdd} disabled={full} className={addButtonClass}>
                <AdminIcon name="plus" className="size-4" />
                Thêm bước
            </button>
            {full ? <p className="text-xs/4 font-medium text-ink-muted">Đã đạt tối đa 100 bước.</p> : null}
        </div>
    );
}

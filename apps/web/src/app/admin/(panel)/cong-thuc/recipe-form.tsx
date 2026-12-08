// Recipe create/edit form: validates like the API, POSTs the full body or PATCHes only changed fields, shows API errors
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FormActions } from '@/components/admin/form-actions';
import { NumberField, SelectField, TextField } from '@/components/admin/fields';
import { changedFields, slugify } from '@/components/admin/form-utils';
import { EditLayout, FormCard, MetaRow } from '@/components/admin/layout-blocks';
import { Notice, type NoticeTone } from '@/components/admin/notice';
import { useAdminMutation } from '@/components/admin/use-admin-mutation';
import type { AdminRecipeDetail, AdminRecipeResponse, Difficulty } from '@/lib/api/admin-types';
import {
    API_FIELD_MESSAGES,
    DIFFICULTIES,
    RECIPE_LIMITS,
    buildRecipeBody,
    emptyRecipeValues,
    newIngredientRow,
    newStepRow,
    validateRecipe,
    valuesFromRecipe,
    type DishOption,
    type IngredientRow,
    type RecipeErrors,
    type RecipeFormValues,
    type StepRow,
} from './recipe-values';
import { IngredientEditor, StepEditor, type RowAction } from './row-editors';

export type RecipeFormProps = { dishes: DishOption[]; recipe?: AdminRecipeDetail; created?: boolean };

type ScalarField = 'title' | 'slug' | 'dishId' | 'servings' | 'cookMinutes';

const SCALAR_FIELDS: ScalarField[] = ['title', 'slug', 'dishId', 'servings', 'cookMinutes'];

const DISH_MISSING = 'Món ăn không tồn tại';

function moveItem<T>(items: T[], index: number, offset: -1 | 1): T[] {
    const target = index + offset;
    if (target < 0 || target >= items.length) {
        return items;
    }
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
}

function errorCount(errors: RecipeErrors): number {
    return Object.keys(errors).length;
}

export function RecipeForm({ dishes, recipe, created = false }: RecipeFormProps) {
    const router = useRouter();
    const isEdit = recipe !== undefined;
    const [start] = useState(() =>
        recipe ? valuesFromRecipe(recipe) : { values: emptyRecipeValues(), skippedSteps: 0 },
    );
    const [values, setValues] = useState<RecipeFormValues>(start.values);
    const [baselineValues, setBaselineValues] = useState<RecipeFormValues>(start.values);
    const [skippedSteps, setSkippedSteps] = useState(start.skippedSteps);
    const [slugTouched, setSlugTouched] = useState(isEdit);
    const [leaving, setLeaving] = useState(false);
    const [errors, setErrors] = useState<RecipeErrors>({});
    const [notice, setNotice] = useState<{ tone: NoticeTone; text: string } | null>(
        created ? { tone: 'success', text: 'Đã tạo công thức. Bạn có thể tiếp tục chỉnh sửa.' } : null,
    );
    const mutation = useAdminMutation({ fieldMessages: API_FIELD_MESSAGES, refresh: isEdit });
    const formRef = useRef<HTMLFormElement>(null);
    const focusTarget = useRef<string | null>(null);

    useEffect(() => {
        if (focusTarget.current) {
            formRef.current?.querySelector<HTMLElement>(focusTarget.current)?.focus();
            focusTarget.current = null;
        }
    });

    const apiErrors: RecipeErrors = { ...mutation.fieldErrors };
    if (mutation.status === 409 && mutation.error) {
        apiErrors.slug = mutation.error;
    }
    if (mutation.status === 400 && mutation.error === DISH_MISSING) {
        apiErrors.dishId = mutation.error;
    }
    const fieldError = (key: string): string | undefined => errors[key] ?? apiErrors[key];

    const clearError = (key: string) => {
        setErrors((current) => {
            if (!(key in current)) {
                return current;
            }
            const next = { ...current };
            delete next[key];
            return next;
        });
    };

    const setField = (field: ScalarField, value: string) => {
        setValues((current) => {
            const next = { ...current, [field]: value };
            if (field === 'title' && !slugTouched) {
                next.slug = slugify(value, RECIPE_LIMITS.slug);
            }
            return next;
        });
        if (field === 'slug') {
            setSlugTouched(true);
        }
        clearError(field);
    };

    const setDifficulty = (difficulty: Difficulty) => setValues((current) => ({ ...current, difficulty }));

    const changeIngredient = (index: number, field: 'name' | 'quantity' | 'unit', value: string) => {
        setValues((current) => ({
            ...current,
            ingredients: current.ingredients.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
        }));
    };

    const changeStep = (index: number, text: string) => {
        setValues((current) => ({
            ...current,
            steps: current.steps.map((row, i) => (i === index ? { ...row, text } : row)),
        }));
    };

    function rowAction<T extends IngredientRow | StepRow>(
        rows: T[],
        action: RowAction,
        prefix: 'ingredient' | 'step',
        firstField: string,
    ): T[] {
        const row = rows[action.index];
        if (action.kind === 'move') {
            const target = action.index + action.offset;
            const atEdge = target === 0 || target === rows.length - 1;
            const direction = action.offset === -1 ? 'up' : 'down';
            const other = direction === 'up' ? 'down' : 'up';
            focusTarget.current = `[data-focus="${prefix}-${atEdge ? other : direction}-${row.key}"]`;
            return moveItem(rows, action.index, action.offset);
        }
        const neighbour = rows[action.index + 1] ?? rows[action.index - 1];
        focusTarget.current = neighbour
            ? `[data-focus="${prefix}-${firstField}-${neighbour.key}"]`
            : `[data-focus="${prefix}-add"]`;
        return rows.filter((_, i) => i !== action.index);
    }

    const ingredientAction = (action: RowAction) => {
        setValues((current) => ({
            ...current,
            ingredients: rowAction(current.ingredients, action, 'ingredient', 'name'),
        }));
    };

    const stepAction = (action: RowAction) => {
        setValues((current) => ({ ...current, steps: rowAction(current.steps, action, 'step', 'text') }));
    };

    const addIngredient = () => {
        const row = newIngredientRow();
        focusTarget.current = `[data-focus="ingredient-name-${row.key}"]`;
        setValues((current) => ({ ...current, ingredients: [...current.ingredients, row] }));
    };

    const addStep = () => {
        const row = newStepRow();
        focusTarget.current = `[data-focus="step-text-${row.key}"]`;
        setValues((current) => ({ ...current, steps: [...current.steps, row] }));
    };

    const showErrors = (found: RecipeErrors): boolean => {
        setErrors(found);
        const count = errorCount(found);
        if (count === 0) {
            return false;
        }
        setNotice({ tone: 'error', text: `Chưa lưu: còn ${count} ô cần sửa.` });
        focusTarget.current = '[aria-invalid="true"]';
        return true;
    };

    const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (mutation.pending || leaving) {
            return;
        }
        setNotice(null);
        mutation.reset();
        const body = buildRecipeBody(values);

        if (!isEdit) {
            if (showErrors(validateRecipe(values))) {
                return;
            }
            const result = await mutation.run<AdminRecipeResponse>('/admin/recipes', 'POST', body);
            if (result.ok) {
                setLeaving(true);
                router.push(`/admin/cong-thuc/${result.data.recipe.id}?da-tao=1`);
            }
            return;
        }

        const changes = changedFields(buildRecipeBody(baselineValues), body);
        const changedKeys = Object.keys(changes);
        const editedKeys = SCALAR_FIELDS.filter((field) => values[field] !== baselineValues[field]);
        if (showErrors(validateRecipe(values, [...changedKeys, ...editedKeys]))) {
            return;
        }
        if (changedKeys.length === 0) {
            setNotice({ tone: 'info', text: 'Chưa có thay đổi nào để lưu.' });
            return;
        }
        const result = await mutation.run<AdminRecipeResponse>(`/admin/recipes/${recipe.id}`, 'PATCH', changes);
        if (result.ok) {
            const saved = valuesFromRecipe(result.data.recipe);
            setValues(saved.values);
            setBaselineValues(saved.values);
            setSkippedSteps(saved.skippedSteps);
            setNotice({ tone: 'success', text: 'Đã lưu thay đổi.' });
        }
    };

    const dishOptions = dishes.map((dish) => ({ value: String(dish.id), label: dish.name }));

    return (
        <form ref={formRef} noValidate onSubmit={onSubmit} aria-label={isEdit ? 'Sửa công thức' : 'Thêm công thức'}>
            <EditLayout
                main={
                    <>
                        <FormCard title="Thông tin chung" className="gap-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                <TextField
                                    label="Tiêu đề"
                                    name="title"
                                    required
                                    value={values.title}
                                    maxLength={RECIPE_LIMITS.title}
                                    error={fieldError('title')}
                                    onChange={(event) => setField('title', event.target.value)}
                                />
                                <TextField
                                    label="Slug"
                                    name="slug"
                                    required
                                    value={values.slug}
                                    maxLength={RECIPE_LIMITS.slug}
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    hint="Chữ thường không dấu, số và dấu gạch ngang; dùng trong đường dẫn."
                                    error={fieldError('slug')}
                                    onChange={(event) => setField('slug', event.target.value)}
                                />
                            </div>
                            <div className="grid gap-4 md:grid-cols-3">
                                <SelectField
                                    label="Món ăn"
                                    name="dishId"
                                    required
                                    placeholder="Chọn món ăn"
                                    options={dishOptions}
                                    value={values.dishId}
                                    error={fieldError('dishId')}
                                    onChange={(event) => setField('dishId', event.target.value)}
                                />
                                <NumberField
                                    label="Khẩu phần (người)"
                                    name="servings"
                                    required
                                    min={1}
                                    max={RECIPE_LIMITS.servingsMax}
                                    value={values.servings}
                                    error={fieldError('servings')}
                                    onChange={(event) => setField('servings', event.target.value)}
                                />
                                <NumberField
                                    label="Thời gian nấu (phút)"
                                    name="cookMinutes"
                                    min={1}
                                    max={RECIPE_LIMITS.cookMinutesMax}
                                    hint="Để trống nếu chưa rõ."
                                    value={values.cookMinutes}
                                    error={fieldError('cookMinutes')}
                                    onChange={(event) => setField('cookMinutes', event.target.value)}
                                />
                            </div>
                            <fieldset className="flex flex-col gap-2">
                                <legend className="mb-2 text-sm/5 font-semibold text-ink">Độ khó</legend>
                                <div className="inline-flex w-fit gap-1 rounded-xl bg-muted p-1">
                                    {DIFFICULTIES.map((option) => (
                                        <label key={option.value} className="cursor-pointer">
                                            <input
                                                type="radio"
                                                name="difficulty"
                                                value={option.value}
                                                checked={values.difficulty === option.value}
                                                onChange={() => setDifficulty(option.value)}
                                                className="peer sr-only"
                                            />
                                            <span className="block rounded-[9px] px-5 py-2 text-sm/5 font-medium text-ink-secondary transition-colors peer-checked:bg-surface peer-checked:font-semibold peer-checked:text-ink-brand peer-focus-visible:outline-2 peer-focus-visible:outline-brand">
                                                {option.label}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                                {fieldError('difficulty') ? (
                                    <p className="text-xs/4 font-medium text-ink-brand">{fieldError('difficulty')}</p>
                                ) : null}
                            </fieldset>
                        </FormCard>
                        <FormCard
                            title="Nguyên liệu"
                            description="Tối đa 100 dòng; số lượng và đơn vị có thể để trống. Dùng nút mũi tên để đổi thứ tự."
                            className="gap-4"
                        >
                            <IngredientEditor
                                rows={values.ingredients}
                                errors={errors}
                                listError={fieldError('ingredients')}
                                onChange={changeIngredient}
                                onAction={ingredientAction}
                                onAdd={addIngredient}
                            />
                        </FormCard>
                        <FormCard
                            title="Các bước"
                            description="Mỗi bước một đoạn văn bản thuần; tối đa 100 bước. Thứ tự lưu theo vị trí trong danh sách."
                            className="gap-4"
                        >
                            {skippedSteps > 0 ? (
                                <Notice tone="info">
                                    Có {skippedSteps} bước ở định dạng cũ không hiển thị được. Nếu bạn sửa các bước,
                                    danh sách dưới đây sẽ thay thế toàn bộ.
                                </Notice>
                            ) : null}
                            <StepEditor
                                rows={values.steps}
                                errors={errors}
                                listError={fieldError('steps')}
                                onChange={changeStep}
                                onAction={stepAction}
                                onAdd={addStep}
                            />
                        </FormCard>
                    </>
                }
                side={
                    <>
                        <FormCard title="Tóm tắt">
                            <dl className="flex flex-col gap-4">
                                <MetaRow label="Nguyên liệu" value={`${values.ingredients.length} dòng`} />
                                <MetaRow label="Các bước" value={`${values.steps.length} bước`} />
                                {isEdit ? <MetaRow label="Mã công thức" value={`#${recipe.id}`} /> : null}
                            </dl>
                            {isEdit ? (
                                <Link
                                    href={`/cong-thuc/${encodeURIComponent(baselineValues.slug)}`}
                                    className="text-sm font-semibold text-ink-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand"
                                >
                                    Xem trang công khai
                                </Link>
                            ) : null}
                        </FormCard>
                        {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
                        {mutation.error ? <Notice tone="error">{mutation.error}</Notice> : null}
                        <FormActions
                            layout="stack"
                            pending={mutation.pending || leaving}
                            submitLabel={isEdit ? 'Lưu thay đổi' : 'Tạo công thức'}
                            pendingLabel={isEdit ? 'Đang lưu...' : 'Đang tạo...'}
                            cancelHref="/admin/cong-thuc"
                        />
                    </>
                }
            />
        </form>
    );
}

// Recipe form model: API limits, conversion from the admin detail, Vietnamese validation and the exact request body
import { isSlug, parseInteger } from '@/components/admin/form-utils';
import type { AdminRecipeCreateBody, AdminRecipeDetail, Difficulty } from '@/lib/api/admin-types';

export const RECIPE_LIMITS = {
    title: 250,
    slug: 270,
    servingsMax: 100,
    cookMinutesMax: 10_080,
    steps: 100,
    stepLength: 2000,
    ingredients: 100,
    ingredientName: 200,
    ingredientShort: 50,
} as const;

export const DIFFICULTIES: Array<{ value: Difficulty; label: string }> = [
    { value: 'EASY', label: 'Dễ' },
    { value: 'MEDIUM', label: 'Trung bình' },
    { value: 'HARD', label: 'Khó' },
];

export function difficultyLabel(value: Difficulty): string {
    return DIFFICULTIES.find((item) => item.value === value)?.label ?? value;
}

export type DishOption = { id: number; name: string };

export type IngredientRow = { key: string; name: string; quantity: string; unit: string };
export type StepRow = { key: string; text: string };

export type RecipeFormValues = {
    title: string;
    slug: string;
    dishId: string;
    servings: string;
    cookMinutes: string;
    difficulty: Difficulty;
    ingredients: IngredientRow[];
    steps: StepRow[];
};

export type RecipeErrors = Record<string, string>;

let rowCounter = 0;

export function newRowKey(): string {
    rowCounter += 1;
    return `r${rowCounter}`;
}

export function newIngredientRow(): IngredientRow {
    return { key: newRowKey(), name: '', quantity: '', unit: '' };
}

export function newStepRow(text = ''): StepRow {
    return { key: newRowKey(), text };
}

export function readSteps(raw: unknown): { steps: string[]; skipped: number } {
    if (!Array.isArray(raw)) {
        return { steps: [], skipped: raw === null || raw === undefined ? 0 : 1 };
    }
    const steps: string[] = [];
    let skipped = 0;
    for (const item of raw) {
        if (typeof item === 'string') {
            steps.push(item);
        } else if (item && typeof item === 'object' && typeof (item as { text?: unknown }).text === 'string') {
            steps.push((item as { text: string }).text);
        } else {
            skipped += 1;
        }
    }
    return { steps, skipped };
}

export function emptyRecipeValues(): RecipeFormValues {
    return {
        title: '',
        slug: '',
        dishId: '',
        servings: '2',
        cookMinutes: '',
        difficulty: 'MEDIUM',
        ingredients: [],
        steps: [newStepRow()],
    };
}

export function valuesFromRecipe(recipe: AdminRecipeDetail): { values: RecipeFormValues; skippedSteps: number } {
    const { steps, skipped } = readSteps(recipe.steps);
    return {
        values: {
            title: recipe.title,
            slug: recipe.slug,
            dishId: String(recipe.dish.id),
            servings: String(recipe.servings),
            cookMinutes: recipe.cookMinutes === null ? '' : String(recipe.cookMinutes),
            difficulty: recipe.difficulty,
            ingredients: recipe.ingredients.map((item) => ({
                key: newRowKey(),
                name: item.name,
                quantity: item.quantity ?? '',
                unit: item.unit ?? '',
            })),
            steps: steps.map((text) => newStepRow(text)),
        },
        skippedSteps: skipped,
    };
}

function nullableText(value: string): string | null {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
}

function integerOrNull(value: string, min: number, max: number): number | null {
    const parsed = parseInteger(value, min, max);
    return typeof parsed === 'number' ? parsed : null;
}

export function buildRecipeBody(values: RecipeFormValues): AdminRecipeCreateBody {
    return {
        dishId: Number(values.dishId),
        title: values.title.trim(),
        slug: values.slug.trim(),
        servings: integerOrNull(values.servings, 1, RECIPE_LIMITS.servingsMax) ?? 0,
        cookMinutes: integerOrNull(values.cookMinutes, 1, RECIPE_LIMITS.cookMinutesMax),
        difficulty: values.difficulty,
        steps: values.steps.map((step) => step.text.trim()),
        ingredients: values.ingredients.map((row) => ({
            name: row.name.trim(),
            quantity: nullableText(row.quantity),
            unit: nullableText(row.unit),
        })),
    };
}

export function ingredientFieldKey(rowKey: string, field: 'name' | 'quantity' | 'unit'): string {
    return `ingredient-${rowKey}-${field}`;
}

export function stepFieldKey(rowKey: string): string {
    return `step-${rowKey}`;
}

export function errorBodyField(errorKey: string): string {
    if (errorKey.startsWith('ingredient-')) {
        return 'ingredients';
    }
    if (errorKey.startsWith('step-')) {
        return 'steps';
    }
    return errorKey;
}

function validateTitleAndSlug(values: RecipeFormValues, errors: RecipeErrors) {
    const title = values.title.trim();
    if (!title) {
        errors.title = 'Nhập tiêu đề.';
    } else if (title.length > RECIPE_LIMITS.title) {
        errors.title = 'Tiêu đề tối đa 250 ký tự.';
    }
    const slug = values.slug.trim();
    if (!slug) {
        errors.slug = 'Nhập slug.';
    } else if (!isSlug(slug, RECIPE_LIMITS.slug)) {
        errors.slug = 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang (tối đa 270 ký tự).';
    }
}

function validateNumbers(values: RecipeFormValues, errors: RecipeErrors) {
    if (!/^[1-9][0-9]*$/.test(values.dishId)) {
        errors.dishId = 'Chọn món ăn.';
    }
    const servings = parseInteger(values.servings, 1, RECIPE_LIMITS.servingsMax);
    if (servings === null) {
        errors.servings = 'Nhập khẩu phần.';
    } else if (servings === 'invalid') {
        errors.servings = 'Khẩu phần là số nguyên từ 1 đến 100.';
    }
    if (parseInteger(values.cookMinutes, 1, RECIPE_LIMITS.cookMinutesMax) === 'invalid') {
        errors.cookMinutes = 'Thời gian nấu là số nguyên từ 1 đến 10.080 phút.';
    }
}

function validateIngredients(values: RecipeFormValues, errors: RecipeErrors) {
    if (values.ingredients.length > RECIPE_LIMITS.ingredients) {
        errors.ingredients = 'Tối đa 100 nguyên liệu.';
    }
    for (const row of values.ingredients) {
        const name = row.name.trim();
        if (!name) {
            errors[ingredientFieldKey(row.key, 'name')] = 'Nhập tên nguyên liệu hoặc xoá dòng này.';
        } else if (name.length > RECIPE_LIMITS.ingredientName) {
            errors[ingredientFieldKey(row.key, 'name')] = 'Tên tối đa 200 ký tự.';
        }
        if (row.quantity.trim().length > RECIPE_LIMITS.ingredientShort) {
            errors[ingredientFieldKey(row.key, 'quantity')] = 'Tối đa 50 ký tự.';
        }
        if (row.unit.trim().length > RECIPE_LIMITS.ingredientShort) {
            errors[ingredientFieldKey(row.key, 'unit')] = 'Tối đa 50 ký tự.';
        }
    }
}

function validateSteps(values: RecipeFormValues, errors: RecipeErrors) {
    if (values.steps.length === 0) {
        errors.steps = 'Cần ít nhất một bước.';
    } else if (values.steps.length > RECIPE_LIMITS.steps) {
        errors.steps = 'Tối đa 100 bước.';
    }
    for (const step of values.steps) {
        const text = step.text.trim();
        if (!text) {
            errors[stepFieldKey(step.key)] = 'Nhập nội dung bước hoặc xoá bước này.';
        } else if (text.length > RECIPE_LIMITS.stepLength) {
            errors[stepFieldKey(step.key)] = 'Mỗi bước tối đa 2.000 ký tự.';
        }
    }
}

export function validateRecipe(values: RecipeFormValues, onlyFields?: string[]): RecipeErrors {
    const errors: RecipeErrors = {};
    validateTitleAndSlug(values, errors);
    validateNumbers(values, errors);
    validateIngredients(values, errors);
    validateSteps(values, errors);
    if (!onlyFields) {
        return errors;
    }
    return Object.fromEntries(
        Object.entries(errors).filter(([key]) => onlyFields.includes(errorBodyField(key))),
    ) as RecipeErrors;
}

export const API_FIELD_MESSAGES: Record<string, string> = {
    dishId: 'Món ăn không hợp lệ.',
    title: 'Tiêu đề cần 1–250 ký tự.',
    slug: 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang (tối đa 270 ký tự).',
    servings: 'Khẩu phần là số nguyên từ 1 đến 100.',
    cookMinutes: 'Thời gian nấu là số nguyên từ 1 đến 10.080 phút.',
    difficulty: 'Độ khó không hợp lệ.',
    steps: 'Các bước không hợp lệ: cần 1–100 bước, mỗi bước tối đa 2.000 ký tự.',
    ingredients: 'Nguyên liệu không hợp lệ: tối đa 100 dòng, tên tối đa 200 ký tự, số lượng và đơn vị tối đa 50 ký tự.',
};

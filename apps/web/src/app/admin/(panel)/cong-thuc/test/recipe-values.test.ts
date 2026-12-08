// Recipe form model tests: legacy steps, detail conversion, exact request body and Vietnamese validation
import { describe, expect, it } from 'vitest';
import type { AdminRecipeDetail } from '@/lib/api/admin-types';
import {
    buildRecipeBody,
    difficultyLabel,
    emptyRecipeValues,
    ingredientFieldKey,
    readSteps,
    stepFieldKey,
    validateRecipe,
    valuesFromRecipe,
    type RecipeFormValues,
} from '../recipe-values';

const phoBo: AdminRecipeDetail = {
    id: 1,
    title: 'Cách nấu phở bò Hà Nội',
    slug: 'cach-nau-pho-bo',
    servings: 4,
    cookMinutes: 240,
    difficulty: 'HARD',
    image: null,
    dish: { id: 1, name: 'Phở bò', slug: 'pho-bo' },
    steps: ['Chần xương bò, rửa sạch.', 'Nướng hành, gừng cho thơm.'],
    ingredients: [
        { id: 11, name: 'Xương bò', quantity: '1', unit: 'kg' },
        { id: 12, name: 'Hành lá', quantity: null, unit: null },
    ],
};

function valid(overrides: Partial<RecipeFormValues> = {}): RecipeFormValues {
    return { ...valuesFromRecipe(phoBo).values, ...overrides };
}

describe('readSteps', () => {
    it('keeps strings, reads .text from objects and counts what it cannot read', () => {
        expect(readSteps(['Ninh xương', { text: 'Nêm nếm' }, 42, { note: 'x' }])).toEqual({
            steps: ['Ninh xương', 'Nêm nếm'],
            skipped: 2,
        });
        expect(readSteps(null)).toEqual({ steps: [], skipped: 0 });
        expect(readSteps('một chuỗi')).toEqual({ steps: [], skipped: 1 });
    });
});

describe('valuesFromRecipe and buildRecipeBody', () => {
    it('round-trips a recipe into the exact strict body, with null for empty optional text', () => {
        const { values, skippedSteps } = valuesFromRecipe(phoBo);
        expect(skippedSteps).toBe(0);
        expect(values.cookMinutes).toBe('240');
        expect(buildRecipeBody(values)).toEqual({
            dishId: 1,
            title: 'Cách nấu phở bò Hà Nội',
            slug: 'cach-nau-pho-bo',
            servings: 4,
            cookMinutes: 240,
            difficulty: 'HARD',
            steps: ['Chần xương bò, rửa sạch.', 'Nướng hành, gừng cho thơm.'],
            ingredients: [
                { name: 'Xương bò', quantity: '1', unit: 'kg' },
                { name: 'Hành lá', quantity: null, unit: null },
            ],
        });
    });

    it('trims text and sends cookMinutes null when empty', () => {
        const values = valid({ title: '  Phở  ', cookMinutes: ' ' });
        values.ingredients[0] = { ...values.ingredients[0], name: ' Xương bò  ', quantity: '  ', unit: ' g ' };
        values.steps[0] = { ...values.steps[0], text: '  Chần xương. ' };
        const body = buildRecipeBody(values);
        expect(body.title).toBe('Phở');
        expect(body.cookMinutes).toBeNull();
        expect(body.ingredients?.[0]).toEqual({ name: 'Xương bò', quantity: null, unit: 'g' });
        expect(body.steps[0]).toBe('Chần xương.');
    });

    it('starts a new recipe with two servings, medium difficulty, no ingredients and one empty step', () => {
        const values = emptyRecipeValues();
        expect(values).toMatchObject({ servings: '2', difficulty: 'MEDIUM', ingredients: [] });
        expect(values.steps).toHaveLength(1);
        expect(difficultyLabel('EASY')).toBe('Dễ');
        expect(difficultyLabel('MEDIUM')).toBe('Trung bình');
        expect(difficultyLabel('HARD')).toBe('Khó');
    });
});

describe('validateRecipe', () => {
    it('accepts a valid recipe', () => {
        expect(validateRecipe(valid())).toEqual({});
    });

    it('requires title, slug, dish, servings and at least one step', () => {
        const errors = validateRecipe({ ...emptyRecipeValues(), servings: '', steps: [] });
        expect(errors).toMatchObject({
            title: 'Nhập tiêu đề.',
            slug: 'Nhập slug.',
            dishId: 'Chọn món ăn.',
            servings: 'Nhập khẩu phần.',
            steps: 'Cần ít nhất một bước.',
        });
    });

    it('mirrors the API limits', () => {
        const errors = validateRecipe(
            valid({
                title: 'a'.repeat(251),
                slug: 'Phở-Bò',
                servings: '101',
                cookMinutes: '10081',
            }),
        );
        expect(errors.title).toBe('Tiêu đề tối đa 250 ký tự.');
        expect(errors.slug).toMatch(/^Slug chỉ gồm/);
        expect(errors.servings).toBe('Khẩu phần là số nguyên từ 1 đến 100.');
        expect(errors.cookMinutes).toBe('Thời gian nấu là số nguyên từ 1 đến 10.080 phút.');
        expect(validateRecipe(valid({ servings: '100', cookMinutes: '10080', title: 'a'.repeat(250) }))).toEqual({});
        expect(validateRecipe(valid({ servings: '0' })).servings).toBeDefined();
        expect(validateRecipe(valid({ servings: '2.5' })).servings).toBeDefined();
        expect(validateRecipe(valid({ slug: 'a'.repeat(271) })).slug).toBeDefined();
    });

    it('flags blank or too long rows by row key', () => {
        const values = valid();
        const ingredient = { ...values.ingredients[0], name: ' ', quantity: 'x'.repeat(51), unit: 'y'.repeat(51) };
        const step = { ...values.steps[1], text: 'z'.repeat(2001) };
        const errors = validateRecipe({
            ...values,
            ingredients: [ingredient],
            steps: [{ ...values.steps[0], text: '   ' }, step],
        });
        expect(errors[ingredientFieldKey(ingredient.key, 'name')]).toBe('Nhập tên nguyên liệu hoặc xoá dòng này.');
        expect(errors[ingredientFieldKey(ingredient.key, 'quantity')]).toBe('Tối đa 50 ký tự.');
        expect(errors[ingredientFieldKey(ingredient.key, 'unit')]).toBe('Tối đa 50 ký tự.');
        expect(errors[stepFieldKey(values.steps[0].key)]).toBe('Nhập nội dung bước hoặc xoá bước này.');
        expect(errors[stepFieldKey(step.key)]).toBe('Mỗi bước tối đa 2.000 ký tự.');
    });

    it('limits lists to 100 rows', () => {
        const values = valid();
        const many = Array.from({ length: 101 }, (_, index) => ({ ...values.steps[0], key: `s${index}` }));
        const rows = Array.from({ length: 101 }, (_, index) => ({ ...values.ingredients[0], key: `i${index}` }));
        const errors = validateRecipe({ ...values, steps: many, ingredients: rows });
        expect(errors.steps).toBe('Tối đa 100 bước.');
        expect(errors.ingredients).toBe('Tối đa 100 nguyên liệu.');
    });

    it('keeps only errors of the given body fields', () => {
        const values = { ...valid({ title: '' }), steps: [] };
        expect(Object.keys(validateRecipe(values, ['title']))).toEqual(['title']);
        expect(validateRecipe(values, ['servings'])).toEqual({});
        expect(validateRecipe(values, ['steps'])).toEqual({ steps: 'Cần ít nhất một bước.' });
    });
});

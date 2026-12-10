// Locale root layout tests: html lang per locale, fonts, request locale, 404 for unknown locales and localized metadata
import { notFound } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import type { ReactElement, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import LocaleLayout, { generateMetadata } from '../layout';

vi.mock('@/app/fonts', () => ({ fontVariables: 'font-test', BODY_CLASSES: 'body-test' }));

vi.mock('next/navigation', () => ({
    notFound: vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
}));

type Element = ReactElement<{ children: ReactNode; lang?: string; className?: string }>;

function layout(locale: string) {
    return LocaleLayout({ children: <p>Nội dung</p>, params: Promise.resolve({ locale }) }) as Promise<Element>;
}

describe('LocaleLayout', () => {
    it.each(['vi', 'en'])('renders the %s document with fonts and registers the request locale', async (locale) => {
        const html = await layout(locale);
        const body = html.props.children as Element;

        expect(html.type).toBe('html');
        expect(html.props.lang).toBe(locale);
        expect(html.props.className).toBe('font-test');
        expect(body.props.className).toBe('body-test');
        await expect(getLocale()).resolves.toBe(locale);
    });

    it('answers 404 for an unknown locale segment', async () => {
        await expect(layout('fr')).rejects.toThrow('NEXT_NOT_FOUND');
        expect(notFound).toHaveBeenCalled();
    });
});

describe('locale metadata', () => {
    it('uses the site title and description of each locale with the shared title template', async () => {
        await expect(generateMetadata({ params: Promise.resolve({ locale: 'vi' }) })).resolves.toEqual({
            title: { default: 'HaNoiCuisine – Ẩm thực Hà Nội', template: '%s | HaNoiCuisine' },
            description: 'Quán ngon, món theo mùa, công thức và lộ trình ăn uống một ngày ở Hà Nội.',
        });
        await expect(generateMetadata({ params: Promise.resolve({ locale: 'en' }) })).resolves.toEqual({
            title: { default: 'HaNoiCuisine – Hanoi food', template: '%s | HaNoiCuisine' },
            description: 'Where to eat, seasonal dishes, recipes and one-day food itineraries in Hanoi.',
        });
    });

    it('adds nothing for an unknown locale', async () => {
        await expect(generateMetadata({ params: Promise.resolve({ locale: 'fr' }) })).resolves.toEqual({});
    });
});

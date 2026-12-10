// 404 tests: the global page is a full document in the request locale with one main, the site page adds no main
import { screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import SiteNotFound from '@/app/[locale]/(site)/not-found';
import GlobalNotFound, { generateMetadata } from '@/app/global-not-found';
import { renderWithIntl } from '@/test/intl';
import { setServerLocale } from '@/test/next-intl-server';

vi.mock('@/app/fonts', () => ({ fontVariables: 'font-test', BODY_CLASSES: 'body-test' }));

type Element = ReactElement<{ children: ReactNode; lang?: string; className?: string }>;

async function renderGlobal(locale: 'vi' | 'en') {
    setServerLocale(locale);
    const html = (await GlobalNotFound()) as Element;
    const body = html.props.children as Element;
    const provider = body.props.children as Element;
    expect(provider.type).toBe(NextIntlClientProvider);
    renderWithIntl(provider.props.children as ReactElement, { locale });
    return { html, body };
}

describe('global not-found page', () => {
    it('renders a Vietnamese document with fonts and one main holding the message and a home link', async () => {
        const { html, body } = await renderGlobal('vi');

        expect(html.type).toBe('html');
        expect(html.props.lang).toBe('vi');
        expect(html.props.className).toBe('font-test');
        expect(body.props.className).toBe('body-test');
        expect(screen.getAllByRole('main')).toHaveLength(1);
        expect(screen.getByRole('main')).toContainElement(
            screen.getByRole('heading', { level: 1, name: 'Không tìm thấy trang' }),
        );
        expect(screen.getByRole('link', { name: 'Về trang chủ' })).toHaveAttribute('href', '/');
    });

    it('follows the request locale for English URLs', async () => {
        const { html } = await renderGlobal('en');

        expect(html.props.lang).toBe('en');
        expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/en');
    });

    it('titles the page in the request locale', async () => {
        await expect(generateMetadata()).resolves.toEqual({ title: 'Không tìm thấy trang | HaNoiCuisine' });
        setServerLocale('en');
        await expect(generateMetadata()).resolves.toEqual({ title: 'Page not found | HaNoiCuisine' });
    });
});

describe('site not-found page', () => {
    it('does not add a second main inside the public site layout', () => {
        renderWithIntl(<SiteNotFound />);

        expect(screen.queryByRole('main')).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 1, name: 'Không tìm thấy trang' })).toBeInTheDocument();
    });

    it('translates the message and links to the English home page', () => {
        renderWithIntl(<SiteNotFound />, { locale: 'en' });

        expect(screen.getByText('Error 404')).toBeInTheDocument();
        expect(
            screen.getByText("The page you're looking for may have been renamed or no longer exists."),
        ).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/en');
    });
});

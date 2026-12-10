// Self-hosted fonts shared by every root layout: Be Vietnam Pro for text and Lora for headings
import { Be_Vietnam_Pro, Lora } from 'next/font/google';

const beVietnamPro = Be_Vietnam_Pro({
    subsets: ['vietnamese'],
    weight: ['400', '500', '600'],
    variable: '--font-be-vietnam-pro',
    display: 'swap',
});

const lora = Lora({
    subsets: ['vietnamese'],
    variable: '--font-lora',
    display: 'swap',
});

export const fontVariables = `${beVietnamPro.variable} ${lora.variable}`;

export const BODY_CLASSES = 'flex min-h-screen flex-col bg-page font-sans text-ink antialiased';

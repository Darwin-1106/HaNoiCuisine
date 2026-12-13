// App icon generated in code: the logo's H mark in the brand and inverse ink colors from the globals.css tokens
import { ImageResponse } from 'next/og';

export const size = { width: 32, height: 32 };

export const contentType = 'image/png';

const BRAND = '#7a5c36';
const INK_INVERSE = '#fffdf7';

export default function Icon() {
    return new ImageResponse(
        <div
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 9,
                background: BRAND,
                color: INK_INVERSE,
                fontSize: 22,
                fontWeight: 600,
                lineHeight: 1,
            }}
        >
            H
        </div>,
        size,
    );
}

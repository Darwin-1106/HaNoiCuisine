// JsonLd tests: data renders as a JSON-LD block and hostile strings cannot close the script element
import { render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { JsonLd, serializeJsonLd } from '../json-ld';

const hostile = { '@type': 'Restaurant', name: 'Quán </script><script>alert(1)</script> & "ngon"' };

describe('serializeJsonLd', () => {
    it('escapes every "<" so the JSON still parses to the original data', () => {
        const json = serializeJsonLd(hostile);

        expect(json).not.toContain('<');
        expect(json).toContain('\\u003c/script>');
        expect(JSON.parse(json)).toEqual(hostile);
    });
});

describe('JsonLd', () => {
    it('renders one application/ld+json script with the data', () => {
        const { container } = render(<JsonLd data={{ '@type': 'Article', headline: 'Mùa thu' }} />);
        const scripts = container.querySelectorAll('script');

        expect(scripts).toHaveLength(1);
        expect(scripts[0]).toHaveAttribute('type', 'application/ld+json');
        expect(JSON.parse(scripts[0].textContent ?? '')).toEqual({ '@type': 'Article', headline: 'Mùa thu' });
    });

    it('keeps a name containing </script> inside the block in server HTML', () => {
        const html = renderToStaticMarkup(<JsonLd data={hostile} />);

        expect(html.match(/<\/script>/gi)).toHaveLength(1);
        expect(html.endsWith('</script>')).toBe(true);
        expect(html).not.toContain('<script>alert');
        const body = html.replace(/^<script type="application\/ld\+json">/, '').replace(/<\/script>$/, '');
        expect(JSON.parse(body)).toEqual(hostile);
    });
});

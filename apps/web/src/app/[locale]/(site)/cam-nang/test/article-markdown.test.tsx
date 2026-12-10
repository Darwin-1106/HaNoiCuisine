// Markdown renderer tests: raw HTML skipped, safe link handling, GFM tables, images dropped, h1 demoted
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ArticleMarkdown } from '../_components/article-markdown';

describe('ArticleMarkdown', () => {
    it('skips raw HTML instead of rendering it', () => {
        const { container } = render(
            <ArticleMarkdown
                content={'Trước <b>đậm</b> sau\n\n<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">'}
            />,
        );

        expect(container.querySelector('b, script, img')).toBeNull();
        expect(container).not.toHaveTextContent('alert');
        expect(container).not.toHaveTextContent('<b>');
        expect(screen.getByText(/Trước/)).toHaveTextContent('Trước đậm sau');
    });

    it('opens external http and https links in a new tab with noopener noreferrer', () => {
        render(<ArticleMarkdown content="[Bản đồ](https://maps.example.com/pho) và [cũ](http://example.com)" />);

        const link = screen.getByRole('link', { name: /^Bản đồ\s*\(mở trong tab mới\)$/ });
        expect(link).toHaveAttribute('href', 'https://maps.example.com/pho');
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        expect(screen.getByRole('link', { name: /cũ/ })).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('keeps mailto and same-site links in the same tab', () => {
        render(<ArticleMarkdown content="[Thư](mailto:hello@example.com) · [Quán](/quan-an/pho-thin)" />);

        const mail = screen.getByRole('link', { name: 'Thư' });
        expect(mail).toHaveAttribute('href', 'mailto:hello@example.com');
        expect(mail).not.toHaveAttribute('target');
        expect(screen.getByRole('link', { name: 'Quán' })).toHaveAttribute('href', '/quan-an/pho-thin');
    });

    it('renders unsafe or protocol-relative links as plain text', () => {
        render(
            <ArticleMarkdown
                content={
                    '[xấu](javascript:alert(1)) [dữ liệu](data:text/html,hi) [ngoài](//evil.example) [tệp](file:///etc/passwd)'
                }
            />,
        );

        expect(screen.queryByRole('link')).not.toBeInTheDocument();
        expect(screen.getByText('xấu')).toBeInTheDocument();
        expect(screen.getByText('ngoài')).toBeInTheDocument();
    });

    it('renders GFM tables and demotes a Markdown h1 to h2', () => {
        render(<ArticleMarkdown content={'# Tiêu đề\n\n| Món | Giá |\n| --- | --- |\n| Phở | 50.000đ |'} />);

        expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Tiêu đề' })).toBeInTheDocument();
        expect(screen.getByRole('table')).toBeInTheDocument();
        expect(screen.getByRole('cell', { name: 'Phở' })).toBeInTheDocument();
    });

    it('drops Markdown images', () => {
        const { container } = render(<ArticleMarkdown content="![Ảnh phở](https://images.example.com/pho.jpg)" />);

        expect(container.querySelector('img')).toBeNull();
        expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });
});

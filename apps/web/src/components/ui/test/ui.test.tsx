// Shared UI component tests: pagination, states, ratings, tags, food images, page header, pattern and buttons in vi and en
import { render, screen, within } from '@testing-library/react';
import Link from 'next/link';
import { describe, expect, it } from 'vitest';
import { renderWithIntl } from '@/test/intl';
import { buttonClasses } from '../button';
import { Container } from '../container';
import { FoodImage } from '../food-image';
import { PageHeader } from '../page-header';
import { Pagination, PaginationNav } from '../pagination';
import { PatternBackground } from '../pattern-background';
import { RatingStars, RatingSummary } from '../rating-stars';
import { EmptyState, ErrorState } from '../states';
import { Tag } from '../tag';

describe('Pagination', () => {
    it('renders nothing when everything fits on one page', () => {
        const { container } = renderWithIntl(<Pagination page={1} total={12} limit={12} basePath="/quan-an" />);

        expect(container).toBeEmptyDOMElement();
        expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    });

    it('renders nothing for an empty list', () => {
        const { container } = renderWithIntl(<Pagination page={1} total={0} limit={12} basePath="/quan-an" />);

        expect(container).toBeEmptyDOMElement();
    });

    it('links every page, keeps filters and marks the current page', () => {
        renderWithIntl(
            <Pagination
                page={2}
                total={30}
                limit={12}
                basePath="/quan-an"
                query={{ district: 'hoan-kiem', q: 'phở bò', page: '2', dish: undefined, empty: '' }}
            />,
        );

        const nav = screen.getByRole('navigation', { name: 'Phân trang' });
        const links = within(nav).getAllByRole('link');
        expect(links.map((link) => link.textContent)).toEqual(['Trước', '1', '2', '3', 'Sau']);

        expect(within(nav).getByRole('link', { name: '1' })).toHaveAttribute(
            'href',
            '/quan-an?district=hoan-kiem&q=ph%E1%BB%9F+b%C3%B2',
        );
        expect(within(nav).getByRole('link', { name: '3' })).toHaveAttribute(
            'href',
            '/quan-an?district=hoan-kiem&q=ph%E1%BB%9F+b%C3%B2&page=3',
        );
        expect(within(nav).getByRole('link', { name: 'Trước' })).toHaveAttribute(
            'href',
            '/quan-an?district=hoan-kiem&q=ph%E1%BB%9F+b%C3%B2',
        );
        expect(within(nav).getByRole('link', { name: 'Sau' })).toHaveAttribute(
            'href',
            '/quan-an?district=hoan-kiem&q=ph%E1%BB%9F+b%C3%B2&page=3',
        );

        expect(within(nav).getByRole('link', { name: '2' })).toHaveAttribute('aria-current', 'page');
        expect(within(nav).getByRole('link', { name: '1' })).not.toHaveAttribute('aria-current');
        expect(within(nav).getByRole('link', { name: '3' })).not.toHaveAttribute('aria-current');
    });

    it('hides Trước on the first page and Sau on the last page', () => {
        const { rerender } = renderWithIntl(<Pagination page={1} total={25} limit={12} basePath="/mon-an" />);

        expect(screen.queryByRole('link', { name: 'Trước' })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Sau' })).toHaveAttribute('href', '/mon-an?page=2');
        expect(screen.getByRole('link', { name: '1' })).toHaveAttribute('href', '/mon-an');

        rerender(<Pagination page={3} total={25} limit={12} basePath="/mon-an" />);

        expect(screen.getByRole('link', { name: 'Trước' })).toHaveAttribute('href', '/mon-an?page=2');
        expect(screen.queryByRole('link', { name: 'Sau' })).not.toBeInTheDocument();
    });
});

describe('Pagination in English', () => {
    it('translates the labels and prefixes every link with /en', () => {
        renderWithIntl(<Pagination page={2} total={30} limit={12} basePath="/quan-an" query={{ q: 'phở' }} />, {
            locale: 'en',
        });

        const nav = screen.getByRole('navigation', { name: 'Pagination' });
        expect(within(nav).getByRole('link', { name: 'Previous' })).toHaveAttribute(
            'href',
            '/en/quan-an?q=ph%E1%BB%9F',
        );
        expect(within(nav).getByRole('link', { name: 'Next' })).toHaveAttribute(
            'href',
            '/en/quan-an?q=ph%E1%BB%9F&page=3',
        );
    });

    it('prefixes the home path without a trailing slash', () => {
        renderWithIntl(<Pagination page={1} total={30} limit={12} basePath="/" />, { locale: 'en' });

        expect(screen.getByRole('link', { name: '1' })).toHaveAttribute('href', '/en');
        expect(screen.getByRole('link', { name: '2' })).toHaveAttribute('href', '/en?page=2');
    });
});

describe('PaginationNav', () => {
    it('uses the given labels and base path as is, without any locale context', () => {
        render(
            <PaginationNav
                page={2}
                total={30}
                limit={12}
                basePath="/admin/quan-an"
                labels={{ nav: 'Phân trang', previous: 'Trước', next: 'Sau' }}
            />,
        );

        const nav = screen.getByRole('navigation', { name: 'Phân trang' });
        expect(within(nav).getByRole('link', { name: 'Trước' })).toHaveAttribute('href', '/admin/quan-an');
        expect(within(nav).getByRole('link', { name: 'Sau' })).toHaveAttribute('href', '/admin/quan-an?page=3');
    });
});

describe('EmptyState and ErrorState', () => {
    it('EmptyState shows the title and optional content without an alert role', () => {
        renderWithIntl(
            <EmptyState title="Không tìm thấy quán nào">
                <Link href="/quan-an">Xóa bộ lọc</Link>
            </EmptyState>,
        );

        expect(screen.getByText('Không tìm thấy quán nào')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Xóa bộ lọc' })).toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('ErrorState is an alert with default title and message', () => {
        renderWithIntl(<ErrorState />);

        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('Không tải được dữ liệu');
        expect(alert).toHaveTextContent('Máy chủ đang bận hoặc tạm thời không truy cập được. Vui lòng thử lại sau.');
    });

    it('ErrorState accepts a custom title and message', () => {
        renderWithIntl(<ErrorState title="Lỗi tìm kiếm">Thử lại sau ít phút.</ErrorState>);

        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('Lỗi tìm kiếm');
        expect(alert).toHaveTextContent('Thử lại sau ít phút.');
        expect(alert).not.toHaveTextContent('Máy chủ đang bận');
    });
});

describe('RatingStars and RatingSummary', () => {
    it('RatingStars is one image labelled with the Vietnamese score', () => {
        const { container } = renderWithIntl(<RatingStars value={4.666} />);

        expect(screen.getByRole('img', { name: '4,7 trên 5 sao' })).toBeInTheDocument();
        expect(container.querySelectorAll('svg')).toHaveLength(5);
        container.querySelectorAll('svg').forEach((svg) => expect(svg).toHaveAttribute('aria-hidden', 'true'));
    });

    it('RatingStars fills the rounded number of stars', () => {
        const { container } = renderWithIntl(<RatingStars value={3.5} size="md" />);

        const svgs = Array.from(container.querySelectorAll('svg'));
        expect(svgs.filter((svg) => svg.getAttribute('class')?.includes('fill-rating'))).toHaveLength(4);
        expect(svgs[0]).toHaveAttribute('width', '20');
    });

    it('RatingSummary shows the average and the count', () => {
        renderWithIntl(<RatingSummary average={4.7} count={12} />);

        expect(screen.getByText('Điểm trung bình', { exact: false })).toHaveClass('sr-only');
        expect(screen.getByText('(12 đánh giá)')).toBeInTheDocument();
        expect(document.body).toHaveTextContent('Điểm trung bình 4,7(12 đánh giá)');
    });

    it('RatingSummary compact shows only the count number', () => {
        renderWithIntl(<RatingSummary average={5} count={3} compact />);

        expect(document.body).toHaveTextContent('5,0');
        expect(screen.getByText('(3)')).toBeInTheDocument();
        expect(screen.queryByText(/đánh giá\)/)).not.toBeInTheDocument();
    });

    it.each([
        [null, 0],
        [null, 4],
        [4.5, 0],
    ])('RatingSummary says there are no reviews for average %s and count %s', (average, count) => {
        renderWithIntl(<RatingSummary average={average} count={count} />);

        expect(screen.getByText('Chưa có đánh giá')).toBeInTheDocument();
    });
});

describe('English states and ratings', () => {
    it('ErrorState shows the English default title and message', () => {
        renderWithIntl(<ErrorState />, { locale: 'en' });

        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent("Couldn't load the data");
        expect(alert).toHaveTextContent('The server is busy or temporarily unavailable. Please try again later.');
    });

    it('RatingStars and RatingSummary use the English decimal point and plural', () => {
        renderWithIntl(
            <>
                <RatingStars value={4.666} />
                <RatingSummary average={4.7} count={1} />
            </>,
            { locale: 'en' },
        );

        expect(screen.getByRole('img', { name: '4.7 out of 5 stars' })).toBeInTheDocument();
        expect(screen.getByText('(1 review)')).toBeInTheDocument();
        expect(document.body).toHaveTextContent('Average rating 4.7(1 review)');
    });

    it('RatingSummary pluralises and says there are no reviews in English', () => {
        const { rerender } = renderWithIntl(<RatingSummary average={4} count={12} />, { locale: 'en' });
        expect(screen.getByText('(12 reviews)')).toBeInTheDocument();

        rerender(<RatingSummary average={null} count={0} />);
        expect(screen.getByText('No reviews yet')).toBeInTheDocument();
    });
});

describe('Tag', () => {
    it.each([
        [undefined, 'bg-muted'],
        ['neutral', 'bg-muted'],
        ['brand', 'bg-brand-subtle'],
        ['success', 'bg-success-subtle'],
    ] as const)('renders the %s tone', (tone, className) => {
        renderWithIntl(<Tag tone={tone}>Mùa đông</Tag>);

        expect(screen.getByText('Mùa đông')).toHaveClass(className, 'rounded-full');
    });
});

describe('FoodImage', () => {
    it('renders an https image with its alt text', () => {
        renderWithIntl(<FoodImage src="https://images.example.test/pho.jpg" alt="Phở bò" />);

        const image = screen.getByRole('img', { name: 'Phở bò' });
        expect(image.tagName).toBe('IMG');
        expect(image).toHaveAttribute('src', 'https://images.example.test/pho.jpg');
    });

    it.each([
        ['null', null],
        ['an http URL', 'http://images.example.test/pho.jpg'],
        ['a javascript URL', 'javascript:alert(1)'],
        ['a data URL', 'data:image/png;base64,AAAA'],
        ['a protocol-relative URL', '//images.example.test/pho.jpg'],
        ['an empty string', ''],
    ])('renders the monogram placeholder for %s', (_case, src) => {
        const { container } = renderWithIntl(<FoodImage src={src} alt="phở bò" className="aspect-square" />);

        const placeholder = screen.getByRole('img', { name: 'phở bò' });
        expect(placeholder.tagName).toBe('DIV');
        expect(placeholder).toHaveTextContent('P');
        expect(placeholder).toHaveClass('aspect-square');
        expect(container.querySelector('img')).toBeNull();
    });

    it('uses a dot when the alt text is blank', () => {
        renderWithIntl(<FoodImage src={null} alt="  " />);

        expect(document.querySelector('[role="img"]')).toHaveTextContent('·');
    });

    it('uppercases Vietnamese initials', () => {
        renderWithIntl(<FoodImage src={null} alt="đậu phụ" />);

        expect(screen.getByRole('img', { name: 'đậu phụ' })).toHaveTextContent('Đ');
    });
});

describe('PageHeader', () => {
    it('renders the h1, eyebrow, lead and children', () => {
        renderWithIntl(
            <PageHeader eyebrow="Khám phá" title="Quán ăn Hà Nội" lead="Những quán được yêu thích.">
                <button type="button">Lọc</button>
            </PageHeader>,
        );

        expect(screen.getByRole('heading', { level: 1, name: 'Quán ăn Hà Nội' })).toBeInTheDocument();
        expect(screen.getByText('Khám phá')).toBeInTheDocument();
        expect(screen.getByText('Những quán được yêu thích.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Lọc' })).toBeInTheDocument();
    });

    it('omits the eyebrow and lead when not given', () => {
        const { container } = renderWithIntl(<PageHeader title="Món ăn" />);

        expect(screen.getByRole('heading', { level: 1, name: 'Món ăn' })).toBeInTheDocument();
        expect(container.querySelectorAll('p')).toHaveLength(0);
    });
});

describe('PatternBackground', () => {
    it('is hidden from assistive tech and never catches clicks', () => {
        const { container } = renderWithIntl(<PatternBackground />);

        const layer = container.firstElementChild;
        expect(layer).toHaveAttribute('aria-hidden', 'true');
        expect(layer).toHaveClass('pointer-events-none', 'opacity-50');
        expect(layer).toBeEmptyDOMElement();
    });

    it('accepts the lighter opacity', () => {
        const { container } = renderWithIntl(<PatternBackground opacity="opacity-35" />);

        expect(container.firstElementChild).toHaveClass('opacity-35');
        expect(container.firstElementChild).not.toHaveClass('opacity-50');
    });
});

describe('Container', () => {
    it('wraps children and appends extra classes', () => {
        renderWithIntl(<Container className="py-10">Nội dung</Container>);

        expect(screen.getByText('Nội dung')).toHaveClass('mx-auto', 'max-w-7xl', 'py-10');
    });
});

describe('buttonClasses', () => {
    it('defaults to the primary medium pill with a visible focus ring', () => {
        const classes = buttonClasses().split(' ');

        expect(classes).toEqual(
            expect.arrayContaining(['rounded-full', 'bg-brand', 'text-ink-inverse', 'px-6', 'focus-visible:outline-2']),
        );
    });

    it.each([
        ['secondary', 'border-line-strong'],
        ['ghost', 'text-ink-brand'],
    ] as const)('applies the %s variant', (variant, className) => {
        const classes = buttonClasses(variant).split(' ');

        expect(classes).toContain(className);
        expect(classes).not.toContain('bg-brand');
    });

    it.each([
        ['sm', 'px-4'],
        ['md', 'px-6'],
        ['lg', 'px-8'],
    ] as const)('applies the %s size', (size, className) => {
        expect(buttonClasses('primary', size).split(' ')).toContain(className);
    });

    it('appends extra classes and skips an empty extra', () => {
        expect(buttonClasses('primary', 'md', 'w-full').endsWith(' w-full')).toBe(true);
        expect(buttonClasses('primary', 'md', '').endsWith(' ')).toBe(false);
    });
});

// Shared 404 message and home link, used by the root and the public-site not-found pages
import Link from 'next/link';
import { buttonClasses } from './button';
import { Container } from './container';

export function NotFoundContent() {
    return (
        <Container className="flex flex-col items-start gap-4 py-24 md:py-32">
            <p className="text-eyebrow font-medium text-ink-brand uppercase">Lỗi 404</p>
            <h1 className="font-serif text-heading-s text-ink md:text-heading">Không tìm thấy trang</h1>
            <p className="text-ink-secondary">Trang bạn tìm có thể đã bị đổi tên hoặc không còn nữa.</p>
            <Link href="/" className={buttonClasses('primary', 'md', 'mt-4')}>
                Về trang chủ
            </Link>
        </Container>
    );
}

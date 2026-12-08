// 404 page shown for unknown paths and for slugs the API does not find
import Link from 'next/link';
import { buttonClasses } from '@/components/ui/button';
import { Container } from '@/components/ui/container';

export default function NotFound() {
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

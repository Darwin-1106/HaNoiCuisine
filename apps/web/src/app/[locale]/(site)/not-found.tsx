// 404 inside the public site (missing slugs and unknown paths): the site layout already provides the header, main and footer
import { NotFoundContent } from '@/components/ui/not-found-content';

export default function SiteNotFound() {
    return <NotFoundContent />;
}

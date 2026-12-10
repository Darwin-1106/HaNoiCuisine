// 404 page for paths outside every layout group: the message inside its own main landmark
import { NotFoundContent } from '@/components/ui/not-found-content';

export default function NotFound() {
    return (
        <main id="noi-dung" className="flex-1">
            <NotFoundContent />
        </main>
    );
}

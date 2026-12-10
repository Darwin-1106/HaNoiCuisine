// Catch-all for unknown public paths: answers 404 inside the site layout so the page keeps its header and locale
import { notFound } from 'next/navigation';

export default function UnknownPage() {
    notFound();
}

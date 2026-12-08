// Dish card from the design: image, season or best-months tag, Lora name and a link to restaurants serving it
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { FoodImage } from '@/components/ui/food-image';
import { Tag } from '@/components/ui/tag';

type DishCardProps = {
    name: string;
    slug: string;
    image: string | null;
    label?: string | null;
};

export function DishCard({ name, slug, image, label }: DishCardProps) {
    const encoded = encodeURIComponent(slug);
    return (
        <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <FoodImage
                src={image}
                alt={name}
                className="h-32 w-full md:h-60"
                sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
            />
            <div className="flex flex-col items-start gap-2 p-3 md:px-6 md:py-4">
                {label ? <Tag tone="brand">{label}</Tag> : null}
                <h2 className="font-serif text-[17px]/[22px] text-ink md:text-subheading">
                    <Link
                        href={`/mon-an/${encoded}`}
                        className="rounded-sm hover:text-ink-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                        {name}
                    </Link>
                </h2>
                <Link
                    href={`/quan-an?dish=${encoded}`}
                    aria-label={`Xem quán bán món ${name}`}
                    className="hidden items-center gap-2 rounded-sm text-sm font-semibold text-ink-brand hover:text-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand md:inline-flex"
                >
                    Xem quán bán món này
                    <ArrowRight aria-hidden="true" size={16} />
                </Link>
            </div>
        </article>
    );
}

// Ordered itinerary stops: time column, numbered timeline and a card with restaurant, dish and note
import { MapPin } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { FoodImage } from '@/components/ui/food-image';
import { contentLang } from '@/i18n/content';
import { Link } from '@/i18n/navigation';
import type { ItineraryStop } from '@/lib/api/types';
import { formatStartTime, slotLabel, stopAddress, stopWhen } from '../_lib/itinerary';

const linkClass =
    'rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

function NumberBadge({ number }: { number: number }) {
    return (
        <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-ink-inverse ring-4 ring-brand-subtle"
        >
            {number}
        </span>
    );
}

function StopCard({ stop, number }: { stop: ItineraryStop; number: number }) {
    const t = useTranslations('itineraries.detail');
    const locale = useLocale();
    const { restaurant, dish, note } = stop;
    const title = restaurant?.name ?? dish?.name;
    const lang = contentLang(locale);

    return (
        <div className="flex flex-1 gap-3 rounded-2xl border border-line bg-surface p-3 shadow-card md:gap-4 md:p-4">
            <span className="md:hidden">
                <NumberBadge number={number} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1 md:gap-1.5">
                <p className="text-eyebrow font-medium text-ink-brand uppercase md:sr-only">{stopWhen(stop, locale)}</p>
                {restaurant ? (
                    <h3
                        lang={lang}
                        className="font-serif text-[17px]/[22px] text-ink md:font-sans md:text-lg/[26px] md:font-semibold"
                    >
                        <Link href={`/quan-an/${encodeURIComponent(restaurant.slug)}`} className={linkClass}>
                            {restaurant.name}
                        </Link>
                    </h3>
                ) : dish ? (
                    <h3
                        lang={lang}
                        className="font-serif text-[17px]/[22px] text-ink md:font-sans md:text-lg/[26px] md:font-semibold"
                    >
                        <Link href={`/mon-an/${encodeURIComponent(dish.slug)}`} className={linkClass}>
                            {dish.name}
                        </Link>
                    </h3>
                ) : null}
                {restaurant ? (
                    <p className="flex items-start gap-1.5 text-xs font-medium tracking-[0.2px] text-ink-secondary md:text-sm/[22px] md:font-normal md:tracking-normal">
                        <MapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 md:mt-1 md:size-4" />
                        <span>
                            <span className="sr-only">{t('address')}</span>
                            <span lang={lang}>{stopAddress(restaurant)}</span>
                        </span>
                    </p>
                ) : null}
                {restaurant && dish ? (
                    <p className="text-xs font-medium tracking-[0.2px] text-ink-brand md:text-sm/[22px] md:font-normal md:tracking-normal">
                        {t('recommended')}{' '}
                        <Link
                            href={`/mon-an/${encodeURIComponent(dish.slug)}`}
                            lang={lang}
                            className={`${linkClass} underline`}
                        >
                            {dish.name}
                        </Link>
                    </p>
                ) : null}
                {note ? (
                    <p lang={lang} className={title ? 'text-sm/[22px] text-ink' : 'text-base/[26px] text-ink'}>
                        {note}
                    </p>
                ) : null}
            </div>
            {title ? (
                <div aria-hidden="true" className="order-last shrink-0 md:order-first">
                    <FoodImage src={null} alt={title} className="size-16 rounded-[10px] md:h-24 md:w-30" />
                </div>
            ) : null}
        </div>
    );
}

export function StopList({ stops }: { stops: ItineraryStop[] }) {
    const locale = useLocale();

    return (
        <ol className="flex flex-col gap-3 md:gap-0">
            {stops.map((stop, index) => {
                const time = formatStartTime(stop.startTime);
                const isLast = index === stops.length - 1;
                return (
                    <li key={stop.orderNo} className="flex gap-6 md:pb-6">
                        <div aria-hidden="true" className="hidden w-24 shrink-0 flex-col items-start gap-2 md:flex">
                            <span className="inline-flex rounded-full bg-accent-subtle px-3 py-1 text-xs font-medium text-ink-brand">
                                {slotLabel(stop.timeSlot, locale)}
                            </span>
                            {time ? <span className="font-serif text-subheading text-ink">{time}</span> : null}
                        </div>
                        <div aria-hidden="true" className="relative hidden w-7 shrink-0 flex-col items-center md:flex">
                            <NumberBadge number={index + 1} />
                            {isLast ? null : <span className="absolute top-9 -bottom-6 w-0.5 bg-line-strong" />}
                        </div>
                        <StopCard stop={stop} number={index + 1} />
                    </li>
                );
            })}
        </ol>
    );
}

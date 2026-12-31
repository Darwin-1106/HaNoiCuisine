// Dish detail dialog: centered modal on desktop, bottom sheet on phones, with focus trap, Escape and overlay close
'use client';

import { ArrowRight, X } from 'lucide-react';
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { createPortal } from 'react-dom';
import { buttonClasses } from '@/components/ui/button';
import { contentLang } from '@/i18n/content';
import { Link } from '@/i18n/navigation';
import { formatBestMonths } from '@/lib/format';
import { dishEyebrow, dishHref, restaurantsForDishHref, seasonLabel, type HomeDish } from './home-data';

type DishDialogProps = { dish: HomeDish; onClose: () => void };

const FOCUSABLE = 'a[href], button:not([disabled])';
const SWIPE_CLOSE_PX = 60;

export function DishDialog({ dish, onClose }: DishDialogProps) {
    const panelRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const dragRef = useRef<number | null>(null);
    const t = useTranslations('home.dialog');
    const tDish = useTranslations('home.dish');
    const locale = useLocale();
    const lang = contentLang(locale);

    useEffect(() => {
        closeRef.current?.focus();
        const { overflow } = document.body.style;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = overflow;
        };
    }, []);

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            onClose();
            return;
        }
        if (event.key !== 'Tab') {
            return;
        }
        const focusable = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
        }
    };

    const onHandleDown = (event: PointerEvent<HTMLDivElement>) => {
        dragRef.current = event.clientY;
    };

    const onHandleUp = (event: PointerEvent<HTMLDivElement>) => {
        if (dragRef.current !== null && event.clientY - dragRef.current > SWIPE_CLOSE_PX) {
            onClose();
        }
        dragRef.current = null;
    };

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center lg:p-6" onKeyDown={onKeyDown}>
            <div
                aria-hidden="true"
                data-testid="dish-dialog-overlay"
                className="absolute inset-0 bg-inverse/45 lg:bg-inverse/50"
                onClick={onClose}
            />
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="dish-dialog-title"
                aria-describedby={dish.description ? 'dish-dialog-description' : undefined}
                className="home-dialog relative flex max-h-[88vh] w-full flex-col gap-3.5 overflow-y-auto rounded-t-3xl bg-surface px-6 pt-3 pb-7 shadow-dialog lg:max-w-[600px] lg:gap-5 lg:rounded-[20px] lg:px-10 lg:pt-9 lg:pb-8"
            >
                <div
                    aria-hidden="true"
                    className="-mt-1 flex justify-center py-1 lg:hidden"
                    onPointerDown={onHandleDown}
                    onPointerUp={onHandleUp}
                >
                    <span className="h-1 w-10 rounded-sm bg-line-strong" />
                </div>

                <div className="flex items-start justify-between gap-4">
                    <div className="flex flex-col gap-2">
                        <p className="text-eyebrow font-medium text-ink-brand uppercase">{dishEyebrow(dish, tDish)}</p>
                        <h2
                            id="dish-dialog-title"
                            lang={lang}
                            className="font-serif text-heading-s text-ink lg:text-heading"
                        >
                            {dish.name}
                        </h2>
                    </div>
                    <button
                        ref={closeRef}
                        type="button"
                        onClick={onClose}
                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-line-strong bg-page text-ink transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                        <X aria-hidden="true" className="size-[18px]" />
                        <span className="sr-only">{t('close')}</span>
                    </button>
                </div>

                {dish.description ? (
                    <p id="dish-dialog-description" lang={lang} className="text-base/[26px] text-ink-secondary">
                        {dish.description}
                    </p>
                ) : null}

                {dish.seasons.length > 0 ? (
                    <>
                        <hr className="border-line" />
                        <h3 className="text-sm font-semibold text-ink">{t('bestTime')}</h3>
                        <dl className="grid grid-cols-2 gap-2.5">
                            {dish.seasons.map((item) => (
                                <div
                                    key={item.season.slug}
                                    className="flex flex-col gap-1 rounded-xl bg-muted px-3 py-2.5 lg:px-3.5 lg:py-3"
                                >
                                    <dt className="text-xs font-medium tracking-[0.2px] text-ink-muted">
                                        {seasonLabel(item.season, tDish)}
                                    </dt>
                                    <dd className="text-sm font-semibold text-ink">
                                        {formatBestMonths(item.bestMonths, locale) ?? t('wholeSeason')}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </>
                ) : null}

                <hr className="hidden border-line lg:block" />

                <div className="flex flex-col gap-2 lg:flex-row-reverse lg:items-center">
                    <Link
                        href={dishHref(dish.slug)}
                        className={buttonClasses('primary', 'md', 'max-lg:px-8 max-lg:py-4 max-lg:text-lg/[26px]')}
                    >
                        {t('dishPage')}
                        <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                    <Link href={restaurantsForDishHref(dish.slug)} className={buttonClasses('ghost', 'md')}>
                        {t('findRestaurants')}
                    </Link>
                </div>
            </div>
        </div>,
        document.body,
    );
}

// Dish picker: radio group of plate thumbnails, paged four at a time on desktop and a swipe strip on phones
'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Image from 'next/image';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { contentLang } from '@/i18n/content';
import { PICKER_PAGE_SIZE, type HomeDish } from './home-data';

type DishPickerProps = { dishes: HomeDish[]; selected: number; onSelect: (index: number) => void };

const pad = (value: number) => String(value).padStart(2, '0');

const pageNavClass =
    'size-11 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface text-ink transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

function PlateThumb({ dish }: { dish: HomeDish }) {
    const shell =
        'relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted shadow-[0_3px_8px_rgb(61_46_31/0.18)]';
    if (dish.image && dish.image.startsWith('https://')) {
        return (
            <span aria-hidden="true" className={shell}>
                <Image src={dish.image} alt="" fill sizes="64px" className="object-cover" unoptimized />
            </span>
        );
    }
    return (
        <span aria-hidden="true" className={shell}>
            <span className="font-serif text-heading-s text-line-strong">
                {dish.name.trim().charAt(0).toLocaleUpperCase('vi-VN')}
            </span>
        </span>
    );
}

export function DishPicker({ dishes, selected, onSelect }: DishPickerProps) {
    const count = dishes.length;
    const pageCount = Math.max(1, Math.ceil(count / PICKER_PAGE_SIZE));
    const selectedPage = Math.floor(selected / PICKER_PAGE_SIZE);
    const [browse, setBrowse] = useState<{ page: number; from: number } | null>(null);
    const page = browse && browse.from === selected ? browse.page : selectedPage;
    const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
    const pendingFocus = useRef<number | null>(null);
    const stripRef = useRef<HTMLDivElement>(null);
    const t = useTranslations('home.picker');
    const lang = contentLang(useLocale());
    const tabStop = Math.floor(selected / PICKER_PAGE_SIZE) === page ? selected : page * PICKER_PAGE_SIZE;

    useEffect(() => {
        const strip = stripRef.current;
        const item = itemRefs.current[selected];
        if (strip && item && strip.scrollWidth > strip.clientWidth && typeof strip.scrollTo === 'function') {
            strip.scrollTo({ left: Math.max(0, item.offsetLeft - 12) });
        }
    }, [selected]);

    useEffect(() => {
        if (pendingFocus.current !== null) {
            itemRefs.current[pendingFocus.current]?.focus();
            pendingFocus.current = null;
        }
    }, [selected]);

    const choose = (index: number, moveFocus: boolean) => {
        setBrowse(null);
        onSelect(index);
        if (moveFocus) {
            pendingFocus.current = index === selected ? null : index;
        }
    };

    const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        let next: number | null = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
            next = (index + 1) % count;
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
            next = (index - 1 + count) % count;
        } else if (event.key === 'Home') {
            next = 0;
        } else if (event.key === 'End') {
            next = count - 1;
        }
        if (next !== null) {
            event.preventDefault();
            choose(next, true);
        }
    };

    const turnPage = (delta: number) => setBrowse({ page: (page + delta + pageCount) % pageCount, from: selected });

    return (
        <section
            aria-labelledby="chon-mon"
            className="flex flex-col gap-3.5 pb-10 pl-4 lg:gap-5 lg:px-[120px] lg:pb-[72px]"
        >
            <div className="flex items-baseline justify-between pr-5 pl-1 lg:px-0">
                <h2 id="chon-mon" className="text-base/[26px] text-ink-secondary">
                    {t.rich('title', {
                        strong: (chunks) => <span className="font-semibold text-ink">{chunks}</span>,
                    })}
                </h2>
                {pageCount > 1 ? (
                    <p className="hidden text-eyebrow font-medium text-ink-muted uppercase lg:block">
                        {t('page', { page: pad(page + 1), total: pad(pageCount) })}
                    </p>
                ) : null}
            </div>

            <div className="flex items-center gap-4">
                {pageCount > 1 ? (
                    <button
                        type="button"
                        onClick={() => turnPage(-1)}
                        className={`${pageNavClass} hidden lg:inline-flex`}
                    >
                        <ChevronLeft aria-hidden="true" className="size-[18px]" />
                        <span className="sr-only">{t('previous')}</span>
                    </button>
                ) : null}
                <div
                    ref={stripRef}
                    role="radiogroup"
                    aria-labelledby="chon-mon"
                    className="home-picker relative flex flex-1 snap-x snap-mandatory gap-3 overflow-x-auto py-1.5 pr-5 pl-1 lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible lg:p-0"
                >
                    {dishes.map((dish, index) => {
                        const checked = index === selected;
                        const inPage = Math.floor(index / PICKER_PAGE_SIZE) === page;
                        return (
                            <button
                                key={dish.slug}
                                ref={(node) => {
                                    itemRefs.current[index] = node;
                                }}
                                type="button"
                                role="radio"
                                aria-checked={checked}
                                tabIndex={index === tabStop ? 0 : -1}
                                onClick={() => choose(index, false)}
                                onKeyDown={(event) => onKeyDown(event, index)}
                                className={`flex w-[120px] shrink-0 snap-start flex-col items-center gap-2 rounded-[14px] border px-3.5 pt-3.5 pb-3 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:min-h-[94px] lg:w-auto lg:flex-row lg:gap-3.5 lg:rounded-xl lg:p-3.5 lg:text-left ${
                                    checked
                                        ? 'border-line-brand bg-brand-subtle'
                                        : 'border-line bg-surface hover:border-line-strong'
                                } ${inPage ? '' : 'lg:hidden'}`}
                            >
                                <PlateThumb dish={dish} />
                                <span lang={lang} className="font-serif text-title text-ink">
                                    {dish.name}
                                </span>
                            </button>
                        );
                    })}
                </div>
                {pageCount > 1 ? (
                    <button
                        type="button"
                        onClick={() => turnPage(1)}
                        className={`${pageNavClass} hidden lg:inline-flex`}
                    >
                        <ChevronRight aria-hidden="true" className="size-[18px]" />
                        <span className="sr-only">{t('next')}</span>
                    </button>
                ) : null}
            </div>

            {pageCount > 1 ? (
                <div aria-hidden="true" className="hidden items-center justify-center gap-2 lg:flex">
                    {Array.from({ length: pageCount }, (_, index) => (
                        <span
                            key={index}
                            className={`rounded-[3px] transition-all ${index === page ? 'h-1 w-6 bg-brand' : 'size-1.5 bg-line-strong'}`}
                        />
                    ))}
                </div>
            ) : null}
        </section>
    );
}

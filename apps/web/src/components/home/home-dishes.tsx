// Interactive dish showcase: rotating table, selected dish block, dish picker and the detail dialog kept in sync
'use client';

import { ArrowRight } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState, type FocusEvent } from 'react';
import { buttonClasses } from '@/components/ui/button';
import { contentLang } from '@/i18n/content';
import { DishDialog } from './dish-dialog';
import { DishPicker } from './dish-picker';
import { dishEyebrow, type HomeDish } from './home-data';
import { RotatingTable } from './rotating-table';

type HomeDishesProps = { dishes: HomeDish[]; initialIndex: number };

export function HomeDishes({ dishes, initialIndex }: HomeDishesProps) {
    const [selected, setSelected] = useState(() => Math.min(Math.max(initialIndex, 0), dishes.length - 1));
    const [dialogOpen, setDialogOpen] = useState(false);
    const [focusWithin, setFocusWithin] = useState(false);
    const [stopped, setStopped] = useState(false);
    const detailButtonRef = useRef<HTMLButtonElement>(null);
    const dish = dishes[selected];
    const t = useTranslations('home.dish');
    const lang = contentLang(useLocale());

    const onBlur = (event: FocusEvent<HTMLDivElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setFocusWithin(false);
        }
    };

    const closeDialog = () => {
        setDialogOpen(false);
        detailButtonRef.current?.focus();
    };

    if (!dish) {
        return null;
    }

    return (
        <div onFocus={() => setFocusWithin(true)} onBlur={onBlur}>
            <RotatingTable
                dishes={dishes}
                selected={selected}
                onSelect={setSelected}
                paused={focusWithin || dialogOpen}
                stopped={stopped}
                onToggleStopped={() => setStopped((value) => !value)}
            />

            <section
                aria-labelledby="mon-dang-chon"
                className="flex flex-col items-center gap-2.5 px-4 pt-1 pb-7 text-center lg:gap-3.5 lg:pt-2 lg:pb-10"
            >
                <p className="flex items-center gap-4 text-eyebrow font-medium text-ink-brand uppercase">
                    <span aria-hidden="true" className="hidden h-px w-14 bg-line-strong lg:block" />
                    {dishEyebrow(dish, t)}
                    <span aria-hidden="true" className="hidden h-px w-14 bg-line-strong lg:block" />
                </p>
                <h2 id="mon-dang-chon" lang={lang} className="font-serif text-display-s text-ink lg:text-display">
                    {dish.name}
                </h2>
                <button
                    ref={detailButtonRef}
                    type="button"
                    aria-haspopup="dialog"
                    aria-label={t('detailsLabel', { name: dish.name })}
                    onClick={() => setDialogOpen(true)}
                    className={buttonClasses('ghost', 'md')}
                >
                    {t('details')}
                    <ArrowRight aria-hidden="true" className="size-4" />
                </button>
            </section>

            <DishPicker dishes={dishes} selected={selected} onSelect={setSelected} />

            {dialogOpen ? <DishDialog dish={dish} onClose={closeDialog} /> : null}
        </div>
    );
}

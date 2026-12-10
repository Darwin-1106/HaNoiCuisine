// Ingredient checklist and numbered steps: side by side on desktop, segmented tabs on mobile
'use client';
import { Check } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { contentLang } from '@/i18n/content';
import type { RecipeDetail } from '@/lib/api/types';
import { STEPS_ANCHOR } from './recipe-anchors';

type TabKey = 'nguyen-lieu' | 'cach-lam';

const DESKTOP_QUERY = '(min-width: 1024px)';

function subscribeDesktop(onChange: () => void) {
    if (typeof window.matchMedia !== 'function') {
        return () => undefined;
    }
    const query = window.matchMedia(DESKTOP_QUERY);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
}

function useIsDesktop(): boolean {
    return useSyncExternalStore(
        subscribeDesktop,
        () => typeof window.matchMedia === 'function' && window.matchMedia(DESKTOP_QUERY).matches,
        () => false,
    );
}

const TABS: TabKey[] = ['nguyen-lieu', 'cach-lam'];

type RecipeGuideProps = Pick<RecipeDetail, 'ingredients' | 'steps' | 'servings'>;

function formatAmount(quantity: string | null, unit: string | null): string {
    return [quantity, unit].filter(Boolean).join(' ');
}

export function RecipeGuide({ ingredients, steps, servings }: RecipeGuideProps) {
    const t = useTranslations('recipes.guide');
    const lang = contentLang(useLocale());
    const [active, setActive] = useState<TabKey>('nguyen-lieu');
    const isDesktop = useIsDesktop();
    const panelRole = isDesktop ? undefined : 'tabpanel';
    const tabRefs = useRef<Record<TabKey, HTMLButtonElement | null>>({ 'nguyen-lieu': null, 'cach-lam': null });

    useEffect(() => {
        const syncWithHash = () => {
            if (window.location.hash === `#${STEPS_ANCHOR}`) {
                setActive('cach-lam');
            }
        };
        syncWithHash();
        window.addEventListener('hashchange', syncWithHash);
        return () => window.removeEventListener('hashchange', syncWithHash);
    }, []);

    const labels: Record<TabKey, string> = {
        'nguyen-lieu': t('ingredientsTab', { count: ingredients.length }),
        'cach-lam': t('stepsTab', { count: steps.length }),
    };

    const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        const index = TABS.indexOf(active);
        let next: TabKey | undefined;
        if (event.key === 'ArrowRight') {
            next = TABS[(index + 1) % TABS.length];
        } else if (event.key === 'ArrowLeft') {
            next = TABS[(index - 1 + TABS.length) % TABS.length];
        } else if (event.key === 'Home') {
            next = TABS[0];
        } else if (event.key === 'End') {
            next = TABS[TABS.length - 1];
        }
        if (next) {
            event.preventDefault();
            setActive(next);
            tabRefs.current[next]?.focus();
        }
    };

    const panelClass = (key: TabKey) => (active === key ? '' : 'hidden lg:block');

    return (
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start lg:gap-12">
            <div
                role="tablist"
                aria-label={t('tabs')}
                className="grid grid-cols-2 gap-1 rounded-3xl bg-muted p-1 lg:hidden"
            >
                {TABS.map((key) => (
                    <button
                        key={key}
                        ref={(node) => {
                            tabRefs.current[key] = node;
                        }}
                        type="button"
                        role="tab"
                        id={`tab-${key}`}
                        aria-selected={active === key}
                        aria-controls={`panel-${key}`}
                        tabIndex={active === key ? 0 : -1}
                        onClick={() => setActive(key)}
                        onKeyDown={onTabKeyDown}
                        className="rounded-[20px] px-3 py-2.5 text-sm font-semibold text-ink-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-selected:bg-surface aria-selected:text-ink aria-selected:shadow-card"
                    >
                        {labels[key]}
                    </button>
                ))}
            </div>

            <section
                id="panel-nguyen-lieu"
                role={panelRole}
                aria-labelledby="tieu-de-nguyen-lieu"
                className={`flex flex-col gap-4 rounded-3xl bg-muted p-7 ${panelClass('nguyen-lieu')}`}
            >
                <div className="flex items-baseline justify-between gap-4">
                    <h2 id="tieu-de-nguyen-lieu" className="font-serif text-subheading text-ink">
                        {t('ingredients')}
                    </h2>
                    <p className="text-sm/[22px] text-ink-muted">{t('forServings', { servings })}</p>
                </div>
                {ingredients.length > 0 ? (
                    <ul className="flex flex-col">
                        {ingredients.map((item, index) => {
                            const amount = formatAmount(item.quantity, item.unit);
                            return (
                                <li key={`${item.name}-${index}`} className="border-b border-line-strong">
                                    <label className="group flex cursor-pointer items-center gap-3 py-2.5">
                                        <span className="relative inline-flex shrink-0">
                                            <input
                                                type="checkbox"
                                                className="peer size-5 cursor-pointer appearance-none rounded-md border-[1.5px] border-line-input bg-surface checked:border-brand checked:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                                            />
                                            <Check
                                                aria-hidden="true"
                                                size={14}
                                                strokeWidth={3}
                                                className="pointer-events-none absolute top-1/2 left-1/2 hidden -translate-x-1/2 -translate-y-1/2 text-ink-inverse peer-checked:block"
                                            />
                                        </span>
                                        <span
                                            lang={lang}
                                            className="flex-1 text-base/[26px] text-ink group-has-checked:text-ink-muted group-has-checked:line-through"
                                        >
                                            {item.name}
                                        </span>
                                        {amount ? (
                                            <span className="text-sm font-semibold text-ink-secondary">{amount}</span>
                                        ) : null}
                                    </label>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <p className="text-sm/[22px] text-ink-secondary">{t('noIngredients')}</p>
                )}
            </section>

            <section
                id="panel-cach-lam"
                role={panelRole}
                aria-labelledby="tieu-de-cach-lam"
                className={`flex flex-col gap-7 ${panelClass('cach-lam')}`}
            >
                <h2 id="tieu-de-cach-lam" className="font-serif text-heading-s text-ink lg:text-heading">
                    {t('steps')}
                </h2>
                {steps.length > 0 ? (
                    <ol className="flex flex-col gap-7">
                        {steps.map((step, index) => (
                            <li key={`${index}-${step}`} className="flex gap-5">
                                <span
                                    aria-hidden="true"
                                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-subtle font-serif text-title text-ink-brand"
                                >
                                    {index + 1}
                                </span>
                                <p className="pt-2 text-base/[26px] text-ink">
                                    <span className="sr-only">{t('step', { number: index + 1 })} </span>
                                    <span lang={lang}>{step}</span>
                                </p>
                            </li>
                        ))}
                    </ol>
                ) : (
                    <p className="text-sm/[22px] text-ink-secondary">{t('noSteps')}</p>
                )}
            </section>
        </div>
    );
}

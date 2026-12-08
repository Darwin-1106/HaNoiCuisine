// Round wooden table seen from above: plates in a ring, slow spin, turns the chosen dish to the front
'use client';

import { Pause, Play, RotateCw } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent } from 'react';
import { FoodImage } from '@/components/ui/food-image';
import type { HomeDish } from './home-data';
import { SPIN_DEGREES_PER_MS, nearestAngle, plateAngle, plateFactors, restingRotation } from './table-motion';

type RotatingTableProps = {
    dishes: HomeDish[];
    selected: number;
    onSelect: (index: number) => void;
    paused: boolean;
    stopped: boolean;
    onToggleStopped: () => void;
};

const TURN_MS = 700;
const SWIPE_PX = 40;
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function subscribeReducedMotion(onChange: () => void): () => void {
    if (typeof window.matchMedia !== 'function') {
        return () => {};
    }
    const query = window.matchMedia(REDUCED_MOTION);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
}

const readReducedMotion = () => typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION).matches;

function usePrefersReducedMotion(): boolean {
    return useSyncExternalStore(subscribeReducedMotion, readReducedMotion, () => false);
}

export function RotatingTable({ dishes, selected, onSelect, paused, stopped, onToggleStopped }: RotatingTableProps) {
    const count = dishes.length;
    const tableRef = useRef<HTMLDivElement>(null);
    const [initialAngle] = useState(() => restingRotation(selected, count));
    const angleRef = useRef(initialAngle);
    const turnRef = useRef<{ from: number; to: number; start: number } | null>(null);
    const hoverRef = useRef(false);
    const swipeRef = useRef<{ x: number; swiped: boolean } | null>(null);
    const reduced = usePrefersReducedMotion();
    const spinning = !paused && !stopped && !reduced;
    const spinningRef = useRef(spinning);
    const factors = plateFactors(count);

    useEffect(() => {
        spinningRef.current = spinning;
    }, [spinning]);

    useEffect(() => {
        const target = nearestAngle(angleRef.current, restingRotation(selected, count));
        if (reduced || typeof window.requestAnimationFrame !== 'function') {
            turnRef.current = null;
            angleRef.current = target;
            tableRef.current?.style.setProperty('--table-angle', `${target}deg`);
            return;
        }
        turnRef.current = { from: angleRef.current, to: target, start: performance.now() };
    }, [selected, count, reduced]);

    useEffect(() => {
        if (reduced || typeof window.requestAnimationFrame !== 'function') {
            return;
        }
        let frame = 0;
        let last = performance.now();
        const tick = (now: number) => {
            const elapsed = now - last;
            last = now;
            const turn = turnRef.current;
            if (turn) {
                const progress = Math.min(1, (now - turn.start) / TURN_MS);
                angleRef.current = turn.from + (turn.to - turn.from) * easeInOut(progress);
                if (progress >= 1) {
                    turnRef.current = null;
                }
            } else if (spinningRef.current && !hoverRef.current) {
                angleRef.current += elapsed * SPIN_DEGREES_PER_MS;
            }
            tableRef.current?.style.setProperty('--table-angle', `${angleRef.current}deg`);
            frame = window.requestAnimationFrame(tick);
        };
        frame = window.requestAnimationFrame(tick);
        return () => window.cancelAnimationFrame(frame);
    }, [reduced]);

    const step = (delta: number) => onSelect((selected + delta + count) % count);

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        swipeRef.current = { x: event.clientX, swiped: false };
    };

    const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
        const start = swipeRef.current;
        if (start && Math.abs(event.clientX - start.x) > SWIPE_PX) {
            start.swiped = true;
            step(event.clientX < start.x ? 1 : -1);
        }
    };

    const onTableClick = (index: number | null) => {
        if (swipeRef.current?.swiped) {
            swipeRef.current = null;
            return;
        }
        swipeRef.current = null;
        if (index === null || index === selected) {
            step(1);
        } else {
            onSelect(index);
        }
    };

    const tableStyle = {
        '--table-angle': `${initialAngle}deg`,
        '--plate': factors.plate,
        '--plate-selected': factors.selected,
    } as CSSProperties;

    return (
        <section aria-label="Bàn xoay món ăn" className="home-hero">
            <h1 className="sr-only">HàNội Cuisine: ẩm thực Hà Nội theo mùa</h1>
            <div
                ref={tableRef}
                aria-hidden="true"
                data-testid="home-table"
                className="home-table"
                style={tableStyle}
                onPointerEnter={() => {
                    hoverRef.current = true;
                }}
                onPointerLeave={() => {
                    hoverRef.current = false;
                }}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onClick={() => onTableClick(null)}
            >
                {dishes.map((dish, index) => (
                    <div
                        key={dish.slug}
                        data-testid="home-plate"
                        data-selected={index === selected ? 'true' : undefined}
                        className="home-plate"
                        style={{ '--plate-angle': `${plateAngle(index, count)}deg` } as CSSProperties}
                        onClick={(event) => {
                            event.stopPropagation();
                            onTableClick(index);
                        }}
                    >
                        <FoodImage
                            src={dish.image}
                            alt={dish.name}
                            sizes="(min-width: 1024px) 340px, 200px"
                            className="size-full rounded-full"
                        />
                    </div>
                ))}
            </div>

            <p aria-hidden="true" className="home-hero-caption hidden font-serif text-caption text-ink lg:block">
                Ngon từ
                <br />
                phố cổ.
            </p>
            <p aria-hidden="true" className="home-hero-hint hidden text-sm/[22px] text-ink-muted lg:flex">
                <RotateCw className="size-[22px] shrink-0" />
                <span>
                    Bấm vào bàn.
                    <br />
                    Khám phá món ăn.
                </span>
            </p>
            {reduced ? null : (
                <button
                    type="button"
                    onClick={onToggleStopped}
                    className="home-hero-toggle inline-flex size-9 items-center justify-center rounded-full border border-line-strong bg-surface text-ink transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                    {stopped ? (
                        <Play aria-hidden="true" className="size-4" />
                    ) : (
                        <Pause aria-hidden="true" className="size-4" />
                    )}
                    <span className="sr-only">{stopped ? 'Tiếp tục xoay bàn' : 'Dừng xoay bàn'}</span>
                </button>
            )}
        </section>
    );
}

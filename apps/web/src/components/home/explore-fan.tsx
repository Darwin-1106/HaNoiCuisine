// Half-open folding fan of five linked paper panels, drawn in SVG for desktop and mobile
import { BookOpen, Leaf, Newspaper, Route, Store, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import {
    FAN_PANELS,
    FAN_START,
    FAN_STEP,
    arcOffsetPercent,
    panelAngles,
    pointAt,
    upperArcPath,
    wedgePath,
} from './fan-geometry';

type FanVariant = {
    id: string;
    width: number;
    height: number;
    cx: number;
    cy: number;
    outer: number;
    inner: number;
    ribFrom: number;
    ribTo: number;
    ribWide: number;
    ribThin: number;
    titleRadius: number;
    numberRadius: number;
    titleClass: string;
    iconRadius: number;
    chipRadius: number;
    iconSize: number;
    motifSize: number;
    guard: { thickness: number; leftFrom: number; leftTo: number; rightFrom: number; rightTo: number };
    pivot: number;
    pivotDot: number;
    cord: { width: number; from: number; to: number };
    tassel: { width: number; height: number };
    chips: boolean;
    thread: boolean;
    className: string;
};

const DESKTOP: FanVariant = {
    id: 'd',
    width: 1200,
    height: 840,
    cx: 600,
    cy: 660,
    outer: 560,
    inner: 263.2,
    ribFrom: 46,
    ribTo: 504,
    ribWide: 7,
    ribThin: 4,
    titleRadius: 588,
    numberRadius: 617,
    titleClass: 'text-[20px]',
    iconRadius: 490,
    chipRadius: 395,
    iconSize: 44,
    motifSize: 376,
    guard: { thickness: 10, leftFrom: 34, leftTo: 560, rightFrom: 640, rightTo: 1166 },
    pivot: 72,
    pivotDot: 20,
    cord: { width: 2, from: 690, to: 770 },
    tassel: { width: 16, height: 56 },
    chips: true,
    thread: true,
    className: 'hidden w-full max-w-[1200px] lg:block',
};

const MOBILE: FanVariant = {
    id: 'm',
    width: 390,
    height: 300,
    cx: 195,
    cy: 220,
    outer: 150,
    inner: 63,
    ribFrom: 15,
    ribTo: 135,
    ribWide: 3,
    ribThin: 2,
    titleRadius: 161,
    numberRadius: 177,
    titleClass: 'text-title-s',
    iconRadius: 108,
    chipRadius: 108,
    iconSize: 20,
    motifSize: 160,
    guard: { thickness: 5, leftFrom: 42, leftTo: 182, rightFrom: 208, rightTo: 348 },
    pivot: 28,
    pivotDot: 8,
    cord: { width: 1.5, from: 234, to: 264 },
    tassel: { width: 8, height: 24 },
    chips: false,
    thread: false,
    className: 'w-full max-w-[390px] lg:hidden',
};

const PANEL_ICONS: LucideIcon[] = [Store, Leaf, BookOpen, Newspaper, Route];
const PANEL_FILLS = ['fill-brand-subtle', 'fill-muted', 'fill-brand-subtle', 'fill-muted', 'fill-brand-subtle'];
const RIB_COUNT = 11;

function FanSvg({ variant }: { variant: FanVariant }) {
    const { id, cx, cy, outer, inner } = variant;
    const titleArcId = `fan-title-arc-${id}`;
    const numberArcId = `fan-number-arc-${id}`;
    const motifId = `fan-motif-${id}`;
    const t = useTranslations('home.fan.panels');

    return (
        <svg viewBox={`0 0 ${variant.width} ${variant.height}`} className={`home-fan ${variant.className}`}>
            <defs>
                <path id={titleArcId} d={upperArcPath(cx, cy, variant.titleRadius)} />
                <path id={numberArcId} d={upperArcPath(cx, cy, variant.numberRadius)} />
                <pattern
                    id={motifId}
                    patternUnits="userSpaceOnUse"
                    width={variant.motifSize}
                    height={variant.motifSize}
                >
                    <image href="/images/hoa-tiet-di-tich.webp" width={variant.motifSize} height={variant.motifSize} />
                </pattern>
            </defs>

            <g aria-hidden="true" className="stroke-brand-hover">
                {Array.from({ length: RIB_COUNT }, (_, index) => {
                    const angle = FAN_START + (index * FAN_STEP) / 2;
                    const start = pointAt(cx, cy, variant.ribFrom, angle);
                    const end = pointAt(cx, cy, variant.ribTo, angle);
                    return (
                        <line
                            key={angle}
                            x1={start.x}
                            y1={start.y}
                            x2={end.x}
                            y2={end.y}
                            strokeWidth={index % 2 === 0 ? variant.ribWide : variant.ribThin}
                        />
                    );
                })}
            </g>

            {FAN_PANELS.map((panel, index) => {
                const { from, to, mid } = panelAngles(index);
                const wedge = wedgePath(cx, cy, outer, inner, from, to);
                const Icon = PANEL_ICONS[index];
                const iconCenter = pointAt(cx, cy, variant.iconRadius, mid);
                const chipCenter = pointAt(cx, cy, variant.chipRadius, mid);
                const title = t(`${panel.key}.title`);
                const teaser = t(`${panel.key}.teaser`);
                const chipWidth = Math.round(teaser.length * 7.6 + 28);
                return (
                    <Link key={panel.href} href={panel.href} aria-label={title} className="home-fan-panel">
                        <path d={wedge} className={PANEL_FILLS[index]} />
                        <path d={wedge} fill={`url(#${motifId})`} className="home-fan-motif" />
                        <path d={wedge} className="home-fan-wash" />
                        <path d={wedge} className="home-fan-paper" />
                        <Icon
                            aria-hidden="true"
                            className="home-fan-icon text-ink-brand"
                            x={iconCenter.x - variant.iconSize / 2}
                            y={iconCenter.y - variant.iconSize / 2}
                            width={variant.iconSize}
                            height={variant.iconSize}
                            strokeWidth={1.5}
                        />
                        {variant.chips ? (
                            <g aria-hidden="true" className="home-fan-chip">
                                <rect
                                    x={chipCenter.x - chipWidth / 2}
                                    y={chipCenter.y - 18}
                                    width={chipWidth}
                                    height={36}
                                    rx={18}
                                    className="fill-surface"
                                />
                                <text
                                    x={chipCenter.x}
                                    y={chipCenter.y + 5}
                                    textAnchor="middle"
                                    className="fill-ink-brand font-sans text-sm font-semibold"
                                >
                                    {teaser}
                                </text>
                            </g>
                        ) : null}
                        <text aria-hidden="true" className={`home-fan-title fill-ink font-serif ${variant.titleClass}`}>
                            <textPath href={`#${titleArcId}`} startOffset={arcOffsetPercent(mid)} textAnchor="middle">
                                {title}
                            </textPath>
                        </text>
                        <text
                            aria-hidden="true"
                            className="fill-ink-brand font-sans text-eyebrow font-medium tracking-[0.2em]"
                        >
                            <textPath href={`#${numberArcId}`} startOffset={arcOffsetPercent(mid)} textAnchor="middle">
                                {panel.number}
                            </textPath>
                        </text>
                    </Link>
                );
            })}

            <g aria-hidden="true" className="pointer-events-none">
                {variant.thread ? (
                    <path
                        d={upperArcPath(cx, cy, outer - 11)}
                        fill="none"
                        strokeWidth={2.2}
                        className="stroke-brand opacity-50"
                    />
                ) : null}
                <rect
                    x={variant.guard.leftFrom}
                    y={cy - variant.guard.thickness / 2}
                    width={variant.guard.leftTo - variant.guard.leftFrom}
                    height={variant.guard.thickness}
                    rx={variant.guard.thickness / 2}
                    className="fill-brand-hover"
                />
                <rect
                    x={variant.guard.rightFrom}
                    y={cy - variant.guard.thickness / 2}
                    width={variant.guard.rightTo - variant.guard.rightFrom}
                    height={variant.guard.thickness}
                    rx={variant.guard.thickness / 2}
                    className="fill-brand-hover"
                />
                <line
                    x1={cx}
                    y1={variant.cord.from}
                    x2={cx}
                    y2={variant.cord.to}
                    strokeWidth={variant.cord.width}
                    className="stroke-brand"
                />
                {variant.chips ? <circle cx={cx} cy={variant.cord.to + 1} r={7} className="fill-brand" /> : null}
                <rect
                    x={cx - variant.tassel.width / 2}
                    y={variant.cord.to + (variant.chips ? 6 : 0)}
                    width={variant.tassel.width}
                    height={variant.tassel.height}
                    rx={variant.tassel.width / 2}
                    className="fill-brand"
                />
                {variant.chips
                    ? [-5, 0, 5].map((offset) => (
                          <line
                              key={offset}
                              x1={cx + offset}
                              y1={790}
                              x2={cx + offset}
                              y2={830}
                              strokeWidth={1.5}
                              className="stroke-brand-subtle opacity-60"
                          />
                      ))
                    : null}
                <circle cx={cx} cy={cy} r={variant.pivot / 2} className="home-fan-pivot fill-brand" />
                <circle cx={cx} cy={cy} r={variant.pivotDot / 2} className="fill-brand-subtle" />
            </g>
        </svg>
    );
}

export function ExploreFan() {
    const t = useTranslations('home.fan');

    return (
        <section
            aria-labelledby="kham-pha-ha-noi"
            className="flex flex-col items-center gap-2 pb-12 lg:gap-9 lg:px-[120px] lg:pt-6 lg:pb-16"
        >
            <h2
                id="kham-pha-ha-noi"
                className="flex items-center gap-4 text-eyebrow font-medium text-ink-brand uppercase"
            >
                <span aria-hidden="true" className="hidden h-px w-14 bg-line-strong lg:block" />
                {t('title')}
                <span aria-hidden="true" className="hidden h-px w-14 bg-line-strong lg:block" />
            </h2>
            <nav aria-labelledby="kham-pha-ha-noi" className="flex w-full justify-center">
                <FanSvg variant={DESKTOP} />
                <FanSvg variant={MOBILE} />
            </nav>
        </section>
    );
}

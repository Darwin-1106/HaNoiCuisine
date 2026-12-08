// Pure math for the rotating table: plate sizes for a dish count and the shortest turn to a target angle
export const SPIN_DEGREES_PER_MS = 360 / 240_000;

export function plateFactors(count: number): { plate: number; selected: number } {
    const chord = count > 2 ? 2 * Math.sin(Math.PI / count) : 2;
    const plate = Math.round(Math.min(0.56, 0.85 * chord) * 1000) / 1000;
    const selected = Math.round(Math.min(0.8, plate * 1.42) * 1000) / 1000;
    return { plate, selected };
}

export function plateAngle(index: number, count: number): number {
    return 90 + (index * 360) / count;
}

export function restingRotation(index: number, count: number): number {
    return -(index * 360) / count;
}

export function nearestAngle(current: number, desired: number): number {
    const diff = ((((desired - current) % 360) + 540) % 360) - 180;
    return current + diff;
}

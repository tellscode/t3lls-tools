const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const MIN_HALF_SPAN = 5 * MINUTE;
export const MAX_HALF_SPAN = 28 * DAY;
export const FALLBACK_HALF_SPAN = 12 * HOUR;
export const MAX_PAN_OFFSET = 45 * DAY;

export type TickKind = 'time' | 'day';

export type TimelineTick = {
    at: number;
    kind: TickKind;
};

const TIME_STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 180, 360, 720].map(minutes => minutes * MINUTE);
const DAY_STEPS = [1, 2, 3, 7, 14].map(days => days * DAY);

function clamp(value: number, min: number, max: number) {
    return Math.min(max, Math.max(min, value));
}

function smoothStep(value: number) {
    const t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
}

function logLerp(from: number, to: number, t: number) {
    return Math.exp(Math.log(from) + (Math.log(to) - Math.log(from)) * t);
}

export function getMaxHalfSpan(defaultHalfSpan: number) {
    return Math.max(MAX_HALF_SPAN, defaultHalfSpan * 1.25);
}

/**
 * The default view reaches just past the next rate change. While the phase
 * lasts, that scale stays fixed so the timeline does not creep every second.
 */
export function computeDefaultHalfSpan(timeToNextChange: number | null) {
    if (timeToNextChange === null) return FALLBACK_HALF_SPAN;

    const padded = timeToNextChange * 1.12 + MINUTE;
    return clamp(padded, MIN_HALF_SPAN, MAX_HALF_SPAN);
}

export function clampPanOffset(offset: number) {
    return clamp(offset, -MAX_PAN_OFFSET, MAX_PAN_OFFSET);
}

/**
 * Scroll journey:
 *   0.00 -> next-switch view
 *   1.00 -> widest multi-week view
 *
 * The zoom level stays put once fully zoomed out instead of folding back in.
 */
export function getHalfSpanForProgress(progress: number, defaultHalfSpan: number) {
    const base = clamp(defaultHalfSpan, MIN_HALF_SPAN, getMaxHalfSpan(defaultHalfSpan));
    const max = getMaxHalfSpan(base);

    if (progress <= 0) return base;

    const t = smoothStep(progress);
    return logLerp(base, max, t);
}

export function zoomValueToHalfSpan(value: number, defaultHalfSpan: number) {
    const max = getMaxHalfSpan(defaultHalfSpan);
    const normalized = clamp(value, 0, 1000) / 1000;
    return logLerp(max, MIN_HALF_SPAN, normalized);
}

export function halfSpanToZoomValue(halfSpan: number, defaultHalfSpan: number) {
    const max = getMaxHalfSpan(defaultHalfSpan);
    const bounded = clamp(halfSpan, MIN_HALF_SPAN, max);
    const normalized = Math.log(max / bounded) / Math.log(max / MIN_HALF_SPAN);
    return Math.round(clamp(normalized, 0, 1) * 1000);
}

function chooseStep(viewDuration: number, width: number) {
    const maxTicks = Math.max(2, Math.floor(width / 116));
    const desired = viewDuration / maxTicks;

    if (desired < DAY) {
        const step = TIME_STEPS.find(candidate => candidate >= desired) || TIME_STEPS[TIME_STEPS.length - 1];
        return { step, kind: 'time' as const };
    }

    const days = DAY_STEPS.find(candidate => candidate >= desired) || DAY_STEPS[DAY_STEPS.length - 1];
    return { step: days, kind: 'day' as const };
}

/**
 * Generates wall-clock ticks in the viewer's local timezone. Local Date
 * arithmetic keeps labels on local round times across daylight-saving shifts.
 */
export function getTimelineTicks(
    viewStart: number,
    viewEnd: number,
    width: number,
    bleedPx = 0,
): TimelineTick[] {
    if (width <= 0 || viewEnd <= viewStart) return [];

    const viewDuration = viewEnd - viewStart;
    const { step, kind } = chooseStep(viewDuration, width);
    const ticks: TimelineTick[] = [];
    const seen = new Set<number>();

    // Generate a little beyond the viewport so labels can slide in and out
    // with the timeline instead of popping in once they cross an edge.
    const bleed = bleedPx > 0 ? (bleedPx / width) * viewDuration : 0;
    const rangeStart = viewStart - bleed;
    const rangeEnd = viewEnd + bleed;

    if (kind === 'day') {
        const stepDays = Math.max(1, Math.round(step / DAY));
        const cursor = new Date(rangeStart);
        cursor.setHours(0, 0, 0, 0);
        if (cursor.getTime() < rangeStart) cursor.setDate(cursor.getDate() + 1);

        while (cursor.getTime() < rangeEnd) {
            const at = cursor.getTime();
            if (!seen.has(at)) {
                seen.add(at);
                ticks.push({ at, kind: 'day' });
            }
            cursor.setDate(cursor.getDate() + stepDays);
        }

        return ticks;
    }

    const stepMinutes = Math.max(1, Math.round(step / MINUTE));
    const cursor = new Date(rangeStart);
    cursor.setSeconds(0, 0);
    const minutesOfDay = cursor.getHours() * 60 + cursor.getMinutes();
    const nextMinuteOfDay = Math.ceil(minutesOfDay / stepMinutes) * stepMinutes;
    cursor.setHours(0, nextMinuteOfDay, 0, 0);

    while (cursor.getTime() < rangeEnd) {
        const at = cursor.getTime();
        if (at >= rangeStart && !seen.has(at)) {
            seen.add(at);
            ticks.push({ at, kind: 'time' });
        }
        cursor.setMinutes(cursor.getMinutes() + stepMinutes);
    }

    return ticks;
}

import { getHolidayForInstant, isHolidayCovered } from './holidays';
import type { NextTransition, RateSegment, RateState } from './types';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const PEAK_WINDOWS_UTC = [
    { start: 1 * HOUR, end: 4 * HOUR },
    { start: 6 * HOUR, end: 10 * HOUR },
] as const;

const NEXT_TRANSITION_HORIZON = 21 * DAY;
const BOUNDARY_OFFSETS = [
    0,
    1 * HOUR,
    4 * HOUR,
    6 * HOUR,
    10 * HOUR,
    16 * HOUR,
];

function floorUtcDay(instant: number) {
    return Math.floor(instant / DAY) * DAY;
}

/**
 * Rate changes can only happen at a UTC peak-window edge or at midnight in
 * China (16:00 UTC), when the Chinese public-holiday date changes.
 */
function scheduleBoundaries(start: number, end: number) {
    const boundaries: number[] = [];
    let day = floorUtcDay(start) - DAY;

    while (day <= end + DAY) {
        BOUNDARY_OFFSETS.forEach(offset => {
            const candidate = day + offset;
            if (candidate > start && candidate < end) boundaries.push(candidate);
        });
        day += DAY;
    }

    return boundaries;
}

export function classifyInstant(instant: number): RateState {
    const date = new Date(instant);
    const weekday = date.getUTCDay() >= 1 && date.getUTCDay() <= 5;
    const minuteOfDay = date.getUTCHours() * 60 + date.getUTCMinutes();
    const inWindow = PEAK_WINDOWS_UTC.some(
        window => minuteOfDay >= window.start / MINUTE && minuteOfDay < window.end / MINUTE,
    );
    const holiday = getHolidayForInstant(instant);
    const covered = isHolidayCovered(instant);

    if (weekday && inWindow) {
        if (!covered) return { rate: 'unknown', reason: 'coverage' };
        if (holiday) {
            return {
                rate: 'offpeak',
                reason: 'holiday',
                holidayNameKey: holiday.nameKey,
            };
        }
        return { rate: 'peak', reason: 'window' };
    }

    if (holiday) {
        return {
            rate: 'offpeak',
            reason: 'holiday',
            holidayNameKey: holiday.nameKey,
        };
    }

    if (!weekday) return { rate: 'offpeak', reason: 'weekend' };

    return { rate: 'offpeak', reason: 'window' };
}

export function getNextTransition(now: number): NextTransition {
    const current = classifyInstant(now);

    if (current.rate === 'unknown') {
        return { status: 'coverage', at: now };
    }

    const boundaries = scheduleBoundaries(now, now + NEXT_TRANSITION_HORIZON);

    for (const at of boundaries) {
        const nextState = classifyInstant(at);

        if (nextState.rate === 'unknown') {
            return { status: 'coverage', at };
        }

        if (nextState.rate !== current.rate) {
            return {
                status: 'change',
                at,
                from: current,
                to: nextState,
            };
        }
    }

    return { status: 'none' };
}

/**
 * Builds the visible peak/off-peak ribbons for a time window. Adjacent
 * intervals with the same rate are merged; the returned segments cover
 * [start, end) exactly and are clipped to that window.
 */
export function getRateSegments(start: number, end: number): RateSegment[] {
    if (end <= start) return [];

    const points = [start, ...scheduleBoundaries(start, end), end];
    const segments: RateSegment[] = [];

    for (let index = 0; index < points.length - 1; index += 1) {
        const segmentStart = points[index];
        const segmentEnd = points[index + 1];
        if (segmentEnd <= segmentStart) continue;

        const { rate } = classifyInstant(segmentStart);
        const last = segments[segments.length - 1];

        if (last && last.rate === rate) {
            last.end = segmentEnd;
        } else {
            segments.push({ start: segmentStart, end: segmentEnd, rate });
        }
    }

    return segments;
}

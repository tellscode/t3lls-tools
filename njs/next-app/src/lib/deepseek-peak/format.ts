import type { DurationParts, Locale } from './types';

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function intlLocale(locale: Locale) {
    return locale === 'zh' ? 'zh-CN' : 'en-US';
}

function getFormatter(locale: Locale, timeZone: string, options: Intl.DateTimeFormatOptions) {
    const key = `${locale}|${timeZone}|${JSON.stringify(options)}`;
    const cached = formatterCache.get(key);
    if (cached) return cached;

    const formatter = new Intl.DateTimeFormat(intlLocale(locale), { ...options, timeZone });
    formatterCache.set(key, formatter);
    return formatter;
}

function partsToMap(parts: Intl.DateTimeFormatPart[]) {
    const map: Record<string, string> = {};
    parts.forEach(part => {
        if (part.type !== 'literal') map[part.type] = part.value;
    });
    return map;
}

export function getUserTimeZone() {
    if (typeof window === 'undefined') return 'UTC';
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
        return 'UTC';
    }
}

export function getLocalClockParts(instant: number, timeZone: string, locale: Locale) {
    const formatter = getFormatter(locale, timeZone, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    });
    const map = partsToMap(formatter.formatToParts(instant));

    return {
        hours: map.hour || '00',
        minutes: map.minute || '00',
        seconds: map.second || '00',
    };
}

export function formatLocalDate(instant: number, timeZone: string, locale: Locale) {
    return getFormatter(locale, timeZone, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    }).format(instant);
}

export function formatLocalFullDate(instant: number, timeZone: string, locale: Locale) {
    return getFormatter(locale, timeZone, {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    }).format(instant);
}

export function formatLocalDateTime(instant: number, timeZone: string, locale: Locale) {
    return getFormatter(locale, timeZone, {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).format(instant);
}

export function formatLocalHoverDateTime(instant: number, timeZone: string, locale: Locale) {
    return getFormatter(locale, timeZone, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).format(instant);
}

export function formatTimeZoneLabel(instant: number, timeZone: string, locale: Locale) {
    const readableZone = timeZone.replace(/_/g, ' ');
    if (timeZone === 'UTC' || timeZone === 'Etc/UTC') return 'UTC';

    try {
        const formatter = getFormatter(locale, timeZone, { timeZoneName: 'short' });
        const name = formatter.formatToParts(instant).find(part => part.type === 'timeZoneName')?.value;
        return name ? `${readableZone} · ${name}` : readableZone;
    } catch {
        return readableZone;
    }
}

export function formatUtcTime(instant: number) {
    return new Date(instant).toISOString().slice(11, 16);
}

export function formatUtcClock(instant: number) {
    return new Date(instant).toISOString().slice(11, 19);
}

export function splitDuration(duration: number): DurationParts {
    const totalSeconds = Math.max(0, Math.floor(Math.max(0, duration) / 1000));
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return { days, hours, minutes, seconds };
}

export function formatCompactDuration(
    duration: number,
    locale: Locale,
    units: { days: string; hours: string; minutes: string; seconds: string },
) {
    const { days, hours, minutes, seconds } = splitDuration(duration);
    const gap = locale === 'zh' ? '' : ' ';

    if (days > 0) return `${days}${units.days}${gap}${hours}${units.hours}`;
    if (hours > 0) return `${hours}${units.hours}${gap}${minutes}${units.minutes}`;
    if (minutes > 0) return `${minutes}${units.minutes}`;
    return `${seconds}${units.seconds}`;
}

function formatTickDay(instant: number, timeZone: string, locale: Locale) {
    return getFormatter(locale, timeZone, {
        month: 'short',
        day: 'numeric',
    }).format(instant);
}

export function formatTickLabel(
    instant: number,
    timeZone: string,
    locale: Locale,
    kind: 'time' | 'day',
) {
    if (kind === 'day') return formatTickDay(instant, timeZone, locale);

    const { hours, minutes } = getLocalClockParts(instant, timeZone, locale);
    if (hours === '00' && minutes === '00') {
        return formatTickDay(instant, timeZone, locale);
    }
    return `${hours}:${minutes}`;
}

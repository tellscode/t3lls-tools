import type { CalendarEvent, HolidayNameKey, Locale, LocalizedText } from './types';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const CHINA_OFFSET = 8 * HOUR;

type HolidayPeriod = {
    id: string;
    nameKey: HolidayNameKey;
    start: string;
    end: string;
};

export const HOLIDAY_NAMES: Record<HolidayNameKey, LocalizedText> = {
    newYear: { en: "New Year's Day", zh: '元旦' },
    springFestival: { en: 'Spring Festival', zh: '春节' },
    qingming: { en: 'Qingming Festival', zh: '清明节' },
    laborDay: { en: 'Labour Day', zh: '劳动节' },
    dragonBoat: { en: 'Dragon Boat Festival', zh: '端午节' },
    midAutumn: { en: 'Mid-Autumn Festival', zh: '中秋节' },
    nationalDay: { en: 'National Day', zh: '国庆节' },
    nationalDayMidAutumn: { en: 'National Day & Mid-Autumn Festival', zh: '国庆节、中秋节' },
};

export const HOLIDAY_SOURCES = [
    {
        year: 2025,
        url: 'https://www.gov.cn/zhengce/zhengceku/202411/content_6986383.htm',
    },
    {
        year: 2026,
        url: 'https://www.gov.cn/zhengce/zhengceku/202511/content_7047091.htm',
    },
    {
        year: 2027,
        url: 'https://www.gov.cn/zhengce/content/202611/content_7085101.htm',
    },
] as const;

export const HOLIDAY_CALENDAR = {
    coverageStart: '2025-01-01',
    coverageEnd: '2027-12-31',
    lastVerified: '2026-12-15',
} as const;

const PERIODS: HolidayPeriod[] = [
    // 2025 — 国办发明电〔2024〕12号
    { id: '2025-new-year', nameKey: 'newYear', start: '2025-01-01', end: '2025-01-01' },
    { id: '2025-spring', nameKey: 'springFestival', start: '2025-01-28', end: '2025-02-04' },
    { id: '2025-qingming', nameKey: 'qingming', start: '2025-04-04', end: '2025-04-06' },
    { id: '2025-labor', nameKey: 'laborDay', start: '2025-05-01', end: '2025-05-05' },
    { id: '2025-dragon-boat', nameKey: 'dragonBoat', start: '2025-05-31', end: '2025-06-02' },
    { id: '2025-national', nameKey: 'nationalDayMidAutumn', start: '2025-10-01', end: '2025-10-08' },

    // 2026 — 国办发明电〔2025〕7号
    { id: '2026-new-year', nameKey: 'newYear', start: '2026-01-01', end: '2026-01-03' },
    { id: '2026-spring', nameKey: 'springFestival', start: '2026-02-15', end: '2026-02-23' },
    { id: '2026-qingming', nameKey: 'qingming', start: '2026-04-04', end: '2026-04-06' },
    { id: '2026-labor', nameKey: 'laborDay', start: '2026-05-01', end: '2026-05-05' },
    { id: '2026-dragon-boat', nameKey: 'dragonBoat', start: '2026-06-19', end: '2026-06-21' },
    { id: '2026-mid-autumn', nameKey: 'midAutumn', start: '2026-09-25', end: '2026-09-27' },
    { id: '2026-national', nameKey: 'nationalDay', start: '2026-10-01', end: '2026-10-07' },

    // 2027 — 国办发明电〔2026〕10号
    { id: '2027-new-year', nameKey: 'newYear', start: '2027-01-01', end: '2027-01-03' },
    { id: '2027-spring', nameKey: 'springFestival', start: '2027-02-05', end: '2027-02-13' },
    { id: '2027-qingming', nameKey: 'qingming', start: '2027-04-03', end: '2027-04-05' },
    { id: '2027-labor', nameKey: 'laborDay', start: '2027-05-01', end: '2027-05-05' },
    { id: '2027-dragon-boat', nameKey: 'dragonBoat', start: '2027-06-09', end: '2027-06-09' },
    { id: '2027-mid-autumn', nameKey: 'midAutumn', start: '2027-09-15', end: '2027-09-15' },
    { id: '2027-national', nameKey: 'nationalDay', start: '2027-10-01', end: '2027-10-07' },
];

function parseDateKey(date: string) {
    const [year, month, day] = date.split('-').map(Number);
    return { year, month, day };
}

function dateKeyToUtcMidnight(date: string) {
    const { year, month, day } = parseDateKey(date);
    return Date.UTC(year, month - 1, day);
}

function addDaysToDateKey(date: string, amount: number) {
    return new Date(dateKeyToUtcMidnight(date) + amount * DAY).toISOString().slice(0, 10);
}

function chinaMidnightToUtc(date: string) {
    return dateKeyToUtcMidnight(date) - CHINA_OFFSET;
}

function expandPeriod(period: HolidayPeriod) {
    const days: Array<{ date: string; period: HolidayPeriod }> = [];
    let date = period.start;

    while (date <= period.end) {
        days.push({ date, period });
        date = addDaysToDateKey(date, 1);
    }

    return days;
}

const HOLIDAY_DAYS = new Map<string, { period: HolidayPeriod; nameKey: HolidayNameKey }>();

PERIODS.forEach(period => {
    expandPeriod(period).forEach(({ date }) => {
        HOLIDAY_DAYS.set(date, { period, nameKey: period.nameKey });
    });
});

export function chinaDateKey(instant: number) {
    return new Date(instant + CHINA_OFFSET).toISOString().slice(0, 10);
}

export function chinaYear(instant: number) {
    return new Date(instant + CHINA_OFFSET).getUTCFullYear();
}

export function isHolidayCovered(instant: number) {
    const date = chinaDateKey(instant);
    return date >= HOLIDAY_CALENDAR.coverageStart && date <= HOLIDAY_CALENDAR.coverageEnd;
}

export function getHolidayForInstant(instant: number) {
    return HOLIDAY_DAYS.get(chinaDateKey(instant)) || null;
}

export function getHolidayName(nameKey: HolidayNameKey, locale: Locale) {
    return HOLIDAY_NAMES[nameKey][locale];
}

export function getCalendarEvents(start: number, end: number): CalendarEvent[] {
    const holidayEvents: CalendarEvent[] = [];

    PERIODS.forEach(period => {
        const startAt = chinaMidnightToUtc(period.start);
        const endAt = chinaMidnightToUtc(addDaysToDateKey(period.end, 1));

        if (endAt > start && startAt < end) {
            holidayEvents.push({
                id: `holiday-${period.id}`,
                kind: 'holiday',
                start: startAt,
                end: endAt,
                nameKey: period.nameKey,
            });
        }
    });

    const weekendEvents: CalendarEvent[] = [];
    const firstDay = Math.floor((start - 2 * DAY) / DAY) * DAY;
    const lastDay = Math.ceil(end / DAY) * DAY;

    for (let day = firstDay; day <= lastDay; day += DAY) {
        if (new Date(day).getUTCDay() !== 6) continue;

        const weekendStart = day;
        const weekendEnd = day + 2 * DAY;

        if (weekendEnd > start && weekendStart < end) {
            weekendEvents.push({
                id: `weekend-${weekendStart}`,
                kind: 'weekend',
                start: weekendStart,
                end: weekendEnd,
            });
        }
    }

    return [...holidayEvents, ...weekendEvents];
}

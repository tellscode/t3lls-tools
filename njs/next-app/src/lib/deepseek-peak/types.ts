import type { BuildBucketKey } from './build';

export type Locale = 'en' | 'zh';

export type LocalizedText = {
    en: string;
    zh: string;
};

export type HolidayNameKey =
    | 'newYear'
    | 'springFestival'
    | 'qingming'
    | 'laborDay'
    | 'dragonBoat'
    | 'midAutumn'
    | 'nationalDay'
    | 'nationalDayMidAutumn';

export type Rate = 'peak' | 'offpeak' | 'unknown';

export type RateReason = 'window' | 'weekend' | 'holiday' | 'coverage';

export type RateState = {
    rate: Rate;
    reason: RateReason;
    holidayNameKey?: HolidayNameKey;
};

export type NextTransition =
    | {
        status: 'change';
        at: number;
        from: RateState;
        to: RateState;
    }
    | {
        status: 'coverage';
        at: number;
    }
    | {
        status: 'none';
    };

export type RateSegment = {
    start: number;
    end: number;
    rate: Rate;
};

export type CalendarEvent = {
    id: string;
    kind: 'weekend' | 'holiday';
    start: number;
    end: number;
    nameKey?: HolidayNameKey;
};

export type DurationParts = {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
};

export type TimedCopy = {
    nextChange: string;
    toPeak: string;
    toOffpeak: string;
    unitsShort: {
        days: string;
        hours: string;
        minutes: string;
        seconds: string;
    };
    speech: (label: string, parts: DurationParts) => string;
    coverageNow: string;
    coverageNext: (year: number) => string;
    noChange: string;
};

export type Copy = {
    meta: {
        title: string;
        description: string;
    };
    brand: {
        name: string;
        back: string;
        languageLabel: string;
        themeLabel: string;
        toLight: string;
        toDark: string;
    };
    status: {
        localTime: string;
        peak: string;
        offpeak: string;
        unknown: string;
        detail: {
            peak: string;
            outsideWindow: string;
            weekend: string;
            holiday: (name: string) => string;
            unknown: string;
        };
    };
    countdown: TimedCopy;
    timeline: {
        eyebrow: string;
        title: string;
        viewLabel: string;
        legend: {
            peak: string;
            offpeak: string;
            weekend: string;
            holiday: string;
            unknown: string;
        };
        now: string;
        weekendName: string;
        holidayFallback: string;
        scrollJourney: string;
        panHint: string;
        panLabel: string;
        touchZoom: string;
        manualZoom: string;
        manualZoomReduced: string;
        manualIdle: string;
        ariaLabel: (from: string, to: string) => string;
    };
    controls: {
        groupLabel: string;
        zoomOut: string;
        zoomIn: string;
        reset: string;
        slider: string;
    };
    quotes: {
        eyebrow: string;
        cycle: string;
        peak: string[];
        offpeak: string[];
        unknown: string[];
    };
    build: {
        eyebrow: string;
        cycle: string;
        suggestions: Record<BuildBucketKey, string[]>;
    };
    footer: {
        builtBy: string;
        coverage: string;
        sourcesLabel: string;
        sources: Array<{ label: string; url: string }>;
        note: string;
        unofficial: string;
    };
    a11y: {
        statusAnnouncement: (status: string, detail: string) => string;
    };
};

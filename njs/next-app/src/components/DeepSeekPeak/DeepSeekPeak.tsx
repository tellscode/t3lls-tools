import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useNow } from '../../hooks/useNow';
import { useScrollZoom } from '../../hooks/useScrollZoom';
import { getCopy } from '../../lib/deepseek-peak/copy';
import { formatCompactDuration, getUserTimeZone } from '../../lib/deepseek-peak/format';
import { classifyInstant, getNextTransition } from '../../lib/deepseek-peak/schedule';
import {
    MIN_HALF_SPAN,
    clampPanOffset,
    computeDefaultHalfSpan,
    getHalfSpanForProgress,
    getMaxHalfSpan,
} from '../../lib/deepseek-peak/timeline';
import type { Locale } from '../../lib/deepseek-peak/types';
import BuildSuggestion from './BuildSuggestion';
import PageShell, { type Theme } from './PageShell';
import PeakTimeline from './PeakTimeline';
import QuoteLine from './QuoteLine';
import RateStatus from './RateStatus';
import ZoomControls from './ZoomControls';
import styles from './deepseek-peak.module.scss';

const ZOOM_FACTOR = 1.65;
const DAY = 24 * 60 * 60 * 1000;
const MOBILE_QUERY = '(max-width: 860px), (pointer: coarse)';
const THEME_STORAGE_KEY = 'deepseek-peak-theme';
const THEME_COLORS: Record<Theme, string> = {
    dark: '#070b18',
    light: '#f6f8ff',
};

function clamp(value: number, min: number, max: number) {
    return Math.min(max, Math.max(min, value));
}

function parseLocaleParam(value: string | string[] | undefined): Locale | null {
    const raw = Array.isArray(value) ? value[0] : value;
    if (!raw) return null;

    const normalized = raw.trim().toLowerCase();
    if (normalized === 'en' || normalized === 'en-us' || normalized === 'en_us') return 'en';
    if (
        normalized === 'zh' ||
        normalized === 'cn' ||
        normalized === 'zh-cn' ||
        normalized === 'zh_cn' ||
        normalized === 'zh-hans'
    ) {
        return 'zh';
    }
    return null;
}

export default function DeepSeekPeak() {
    const router = useRouter();
    const [locale, setLocale] = useState<Locale>('en');
    const [theme, setTheme] = useState<Theme>('dark');
    const [timeZone, setTimeZone] = useState<string | null>(null);
    const [manualHalfSpan, setManualHalfSpan] = useState<number | null>(null);
    const [panOffset, setPanOffset] = useState(0);
    const trackRef = useRef<HTMLDivElement>(null);

    const copy = getCopy(locale);
    const now = useNow();
    const compactViewport = useMediaQuery(MOBILE_QUERY);
    const { progress, reduceMotion, resetToTop } = useScrollZoom(trackRef, !compactViewport);

    useEffect(() => {
        setTimeZone(getUserTimeZone());
    }, []);

    useEffect(() => {
        try {
            const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
            if (storedTheme === 'light' || storedTheme === 'dark') {
                setTheme(storedTheme);
            }
        } catch {
            // Storage can be blocked; the default dark theme still applies.
        }
    }, []);

    useEffect(() => {
        const themeColor = document.querySelector('meta[name="theme-color"]');
        if (themeColor) themeColor.setAttribute('content', THEME_COLORS[theme]);
    }, [theme]);

    const handleThemeChange = (nextTheme: Theme) => {
        setTheme(nextTheme);
        try {
            window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        } catch {
            // Keep the in-memory theme if persistence is unavailable.
        }
    };

    useEffect(() => {
        if (!router.isReady) return;

        const urlLocale =
            parseLocaleParam(router.query.lang) ?? parseLocaleParam(router.query.locale);
        setLocale(urlLocale ?? 'en');
    }, [router.isReady, router.query.lang, router.query.locale]);

    const handleLocaleChange = (nextLocale: Locale) => {
        setLocale(nextLocale);

        const nextQuery: Record<string, string | string[] | undefined> = {
            ...router.query,
            lang: nextLocale,
        };
        delete nextQuery.locale;
        void router.replace(
            { pathname: router.pathname, query: nextQuery },
            undefined,
            { shallow: true, scroll: false },
        );
    };

    useEffect(() => {
        document.title = copy.meta.title;
        const description = document.querySelector('meta[name="description"]');
        if (description) description.setAttribute('content', copy.meta.description);
    }, [copy]);

    const ready = now !== null && timeZone !== null;
    const state = useMemo(() => (now === null ? null : classifyInstant(now)), [now]);
    const next = useMemo(() => (now === null ? null : getNextTransition(now)), [now]);

    const transitionKey =
        state?.rate === 'unknown'
            ? 'unknown'
            : next?.status === 'change'
              ? `change-${next.at}`
              : next?.status === 'coverage'
                ? `coverage-${next.at}`
                : `stable-${state?.rate ?? 'pending'}`;

    const timeToNextChange =
        next?.status === 'change' && now !== null ? next.at - now : null;

    // Deliberately keyed to the transition rather than every tick: the
    // default scale stays put for a phase instead of creeping inward.
    const defaultHalfSpan = useMemo(
        () => computeDefaultHalfSpan(timeToNextChange),
        [transitionKey],
    );

    const scrollZoomEnabled = !compactViewport && !reduceMotion;
    const maxHalfSpan = getMaxHalfSpan(defaultHalfSpan);
    const scrollHalfSpan = getHalfSpanForProgress(progress, defaultHalfSpan);
    const halfSpan = clamp(manualHalfSpan ?? scrollHalfSpan, MIN_HALF_SPAN, maxHalfSpan);
    const manualActive = manualHalfSpan !== null;
    const panned = Math.abs(panOffset) > 1000;
    const canReset = manualActive || panned || (scrollZoomEnabled && progress > 0.004);

    const setManualZoom = (value: number) => {
        setManualHalfSpan(clamp(value, MIN_HALF_SPAN, maxHalfSpan));
    };

    const handlePan = (offset: number) => {
        setPanOffset(clampPanOffset(offset));
    };

    const handleReset = () => {
        setManualHalfSpan(null);
        setPanOffset(0);
        if (scrollZoomEnabled) resetToTop();
    };

    const scrollHint = compactViewport
        ? manualActive
            ? copy.timeline.manualZoomReduced
            : copy.timeline.touchZoom
        : reduceMotion
          ? manualActive
              ? copy.timeline.manualZoomReduced
              : copy.timeline.manualIdle
          : manualActive
            ? copy.timeline.manualZoom
            : copy.timeline.scrollJourney;

    const phaseKey =
        state?.rate === 'unknown'
            ? `unknown-${Math.floor((now || 0) / DAY)}`
            : next?.status === 'change'
              ? `phase-${next.at}-${state?.rate}`
              : next?.status === 'coverage'
                ? `coverage-${next.at}`
                : `${state?.rate ?? 'pending'}`;

    const legendItems = [
        { key: 'peak', label: copy.timeline.legend.peak },
        { key: 'offpeak', label: copy.timeline.legend.offpeak },
        { key: 'weekend', label: copy.timeline.legend.weekend },
        { key: 'holiday', label: copy.timeline.legend.holiday },
        { key: 'unknown', label: copy.timeline.legend.unknown },
    ] as const;

    return (
        <PageShell
            locale={locale}
            theme={theme}
            copy={copy}
            onLocaleChange={handleLocaleChange}
            onThemeChange={handleThemeChange}
            trackRef={trackRef}
        >
            {ready && state && next ? (
                <div className={styles.experience}>
                    <RateStatus
                        now={now}
                        timeZone={timeZone}
                        locale={locale}
                        copy={copy}
                        state={state}
                        next={next}
                    />

                    <section className={styles.timelineSection} aria-labelledby="timeline-title">
                        <div className={styles.timelineTop}>
                            <div className={styles.timelineHeadingGroup}>
                                <span className={styles.timelineEyebrow}>{copy.timeline.eyebrow}</span>
                                <div className={styles.timelineTitleRow}>
                                    <h2 id="timeline-title">{copy.timeline.title}</h2>
                                </div>
                            </div>

                            <div className={styles.timelineActions}>
                                <span className={styles.viewChip}>
                                    <span>{copy.timeline.viewLabel}</span>
                                    <strong>
                                        ±{formatCompactDuration(halfSpan, locale, copy.countdown.unitsShort)}
                                    </strong>
                                </span>

                                <ZoomControls
                                    halfSpan={halfSpan}
                                    defaultHalfSpan={defaultHalfSpan}
                                    canReset={canReset}
                                    onZoomIn={() => setManualZoom(halfSpan / ZOOM_FACTOR)}
                                    onZoomOut={() => setManualZoom(halfSpan * ZOOM_FACTOR)}
                                    onSliderChange={setManualZoom}
                                    onReset={handleReset}
                                    copy={copy}
                                />
                            </div>
                        </div>

                        <div className={styles.timelineCard}>
                            <PeakTimeline
                                now={now}
                                halfSpan={halfSpan}
                                panOffset={panOffset}
                                onPanOffsetChange={handlePan}
                                timeZone={timeZone}
                                locale={locale}
                                copy={copy}
                            />

                            <div className={styles.timelineBottom}>
                                <div className={styles.legend}>
                                    {legendItems.map(item => (
                                        <span className={styles.legendItem} key={item.key}>
                                            <span
                                                className={`${styles.legendSwatch} ${styles[`legendSwatch_${item.key}`]}`}
                                                aria-hidden="true"
                                            />
                                            {item.label}
                                        </span>
                                    ))}
                                </div>
                                <span className={styles.scrollHint}>
                                    {scrollHint} · {copy.timeline.panHint}
                                </span>
                            </div>
                        </div>
                    </section>

                    <section
                        className={styles.quoteSection}
                        aria-label={`${copy.quotes.eyebrow} · ${copy.build.eyebrow}`}
                    >
                        <QuoteLine locale={locale} copy={copy} rate={state.rate} phaseKey={phaseKey} />
                        <BuildSuggestion
                            locale={locale}
                            copy={copy}
                            remaining={timeToNextChange}
                            phaseKey={phaseKey}
                        />
                    </section>
                </div>
            ) : (
                <div className={styles.loadingBlock} aria-hidden="true">
                    <span className={styles.loadingPill} />
                    <span className={styles.loadingClock}>--:--<small>--</small></span>
                    <span className={styles.loadingLine} />
                    <span className={styles.loadingCard} />
                </div>
            )}
        </PageShell>
    );
}

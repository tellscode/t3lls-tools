import {
    formatLocalDateTime,
    formatLocalFullDate,
    formatTimeZoneLabel,
    formatUtcClock,
    formatUtcTime,
    getLocalClockParts,
} from '../../lib/deepseek-peak/format';
import { chinaYear, getHolidayName } from '../../lib/deepseek-peak/holidays';
import type { Copy, Locale, NextTransition, RateState } from '../../lib/deepseek-peak/types';
import Countdown from './Countdown';
import styles from './deepseek-peak.module.scss';

type RateStatusProps = {
    now: number;
    timeZone: string;
    locale: Locale;
    copy: Copy;
    state: RateState;
    next: NextTransition;
};

function CalendarIcon() {
    return (
        <svg viewBox="0 0 20 20" aria-hidden="true">
            <rect x="3.25" y="4.75" width="13.5" height="12" rx="2.25" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M6.5 3v3.5M13.5 3v3.5M3.5 8.5h13" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
    );
}

export default function RateStatus({ now, timeZone, locale, copy, state, next }: RateStatusProps) {
    const clock = getLocalClockParts(now, timeZone, locale);
    const statusLabel = copy.status[state.rate];
    const localDate = formatLocalFullDate(now, timeZone, locale);
    const timeZoneLabel = formatTimeZoneLabel(now, timeZone, locale);

    let detail = copy.status.detail.unknown;
    if (state.rate === 'peak') detail = copy.status.detail.peak;
    if (state.rate === 'offpeak' && state.reason === 'window') detail = copy.status.detail.outsideWindow;
    if (state.rate === 'offpeak' && state.reason === 'weekend') detail = copy.status.detail.weekend;
    if (state.rate === 'offpeak' && state.reason === 'holiday') {
        const holidayName = state.holidayNameKey
            ? getHolidayName(state.holidayNameKey, locale)
            : copy.timeline.holidayFallback;
        detail = copy.status.detail.holiday(holidayName);
    }

    // The status pill already says "Off-peak · half rates"; the long
    // "outside peak hours" sentence would just repeat it.
    const showDetail = !(state.rate === 'offpeak' && state.reason === 'window');

    const hasChange = next.status === 'change';
    const targetLabel = hasChange
        ? next.to.rate === 'peak'
            ? copy.countdown.toPeak
            : copy.countdown.toOffpeak
        : '';
    const targetRate = hasChange ? next.to.rate : state.rate;

    return (
        <section
            className={`${styles.statusBlock} ${styles[`statusBlock_${state.rate}`]}`}
            aria-labelledby="rate-status-label"
        >
            <div className={styles.heroMain}>
                <div className={styles.heroHeader}>
                    <div className={`${styles.statusPill} ${styles[`statusPill_${state.rate}`]}`}>
                        <span className={styles.statusDot} aria-hidden="true" />
                        <span id="rate-status-label">{statusLabel}</span>
                    </div>
                    {showDetail && <p className={styles.rateDetail}>{detail}</p>}
                </div>

                {hasChange ? (
                    <>
                        <div className={styles.heroCountdown}>
                            <span
                                className={`${styles.heroCountdownLabel} ${styles[`heroCountdownLabel_${targetRate}`]}`}
                            >
                                {targetLabel}
                            </span>
                            <Countdown remaining={next.at - now} label={targetLabel} copy={copy} />
                        </div>

                        <p className={styles.nextMeta}>
                            <span className={styles.nextMetaLabel}>
                                <CalendarIcon />
                                {copy.countdown.nextChange}
                            </span>
                            <time dateTime={new Date(next.at).toISOString()}>
                                {formatLocalDateTime(next.at, timeZone, locale)}
                            </time>
                            <span className={styles.nextMetaUtc}>{formatUtcTime(next.at)} UTC</span>
                        </p>
                    </>
                ) : (
                    <div className={styles.calendarNote}>
                        <CalendarIcon />
                        <span>
                            {next.status === 'coverage'
                                ? state.rate === 'unknown'
                                    ? copy.countdown.coverageNow
                                    : copy.countdown.coverageNext(chinaYear(next.at))
                                : copy.countdown.noChange}
                        </span>
                    </div>
                )}
            </div>

            <aside className={styles.localPanel} aria-label={copy.status.localTime}>
                <div className={styles.localPanelHead}>
                    <span className={styles.localPanelLabel}>{copy.status.localTime}</span>
                    <span className={styles.localPanelZone}>{timeZoneLabel}</span>
                </div>

                <div
                    className={styles.localClock}
                    role="timer"
                    aria-label={`${copy.status.localTime}: ${clock.hours}:${clock.minutes}:${clock.seconds}`}
                >
                    <span className={styles.localClockMain}>{clock.hours}:{clock.minutes}</span>
                    <span className={styles.localClockSeconds}>:{clock.seconds}</span>
                </div>

                <div className={styles.localPanelFoot}>
                    <span className={styles.localDate}>{localDate}</span>
                    <span className={styles.localUtc}>UTC {formatUtcClock(now)}</span>
                </div>
            </aside>

            <p className={styles.srOnly} aria-live="polite" aria-atomic="true">
                {copy.a11y.statusAnnouncement(statusLabel, detail)}
            </p>
        </section>
    );
}

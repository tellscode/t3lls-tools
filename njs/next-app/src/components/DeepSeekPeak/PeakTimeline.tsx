import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import {
    formatLocalDateTime,
    formatLocalHoverDateTime,
    formatTickLabel,
} from '../../lib/deepseek-peak/format';
import { getCalendarEvents, getHolidayName } from '../../lib/deepseek-peak/holidays';
import { getRateSegments } from '../../lib/deepseek-peak/schedule';
import { getTimelineTicks } from '../../lib/deepseek-peak/timeline';
import type { Copy, Locale } from '../../lib/deepseek-peak/types';
import styles from './deepseek-peak.module.scss';

type PeakTimelineProps = {
    now: number;
    halfSpan: number;
    panOffset: number;
    onPanOffsetChange: (offset: number) => void;
    timeZone: string;
    locale: Locale;
    copy: Copy;
};

function clampPercent(value: number) {
    return Math.min(100, Math.max(0, value));
}

function estimateTagWidth(label: string) {
    let units = 0;
    for (const character of label) {
        units += character.charCodeAt(0) > 255 ? 1.8 : 1;
    }
    return Math.ceil(units * 6.3 + 36);
}

export default function PeakTimeline({
    now,
    halfSpan,
    panOffset,
    onPanOffsetChange,
    timeZone,
    locale,
    copy,
}: PeakTimelineProps) {
    const viewportRef = useRef<HTMLDivElement>(null);
    const tagRef = useRef<HTMLSpanElement>(null);
    const [width, setWidth] = useState(0);
    const [tagWidth, setTagWidth] = useState(0);
    const [hoverFraction, setHoverFraction] = useState<number | null>(null);
    const [dragAnchorInstant, setDragAnchorInstant] = useState<number | null>(null);
    const [dragging, setDragging] = useState(false);
    const dragRef = useRef<{ pointerId: number; startX: number; startOffset: number } | null>(null);

    useEffect(() => {
        const node = viewportRef.current;
        if (!node) return;

        const update = () => setWidth(node.getBoundingClientRect().width);
        update();

        const observer = new ResizeObserver(update);
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    const viewCenter = now + panOffset;
    const viewStart = viewCenter - halfSpan;
    const viewEnd = viewCenter + halfSpan;
    const viewDuration = viewEnd - viewStart;

    const segments = useMemo(() => getRateSegments(viewStart, viewEnd), [viewStart, viewEnd]);
    const events = useMemo(() => getCalendarEvents(viewStart, viewEnd), [viewStart, viewEnd]);
    const ticks = useMemo(
        () => getTimelineTicks(viewStart, viewEnd, width, 64),
        [viewStart, viewEnd, width],
    );

    const holidayEvents = events.filter(event => event.kind === 'holiday');

    const toPercent = (instant: number) => ((instant - viewStart) / (viewEnd - viewStart)) * 100;
    const positionFor = (start: number, end: number) => {
        const left = clampPercent(toPercent(start));
        const right = clampPercent(toPercent(end));
        return { left, width: Math.max(0, right - left) };
    };

    const placedTags: Array<{
        id: string;
        kind: 'weekend' | 'holiday';
        label: string;
        left: number;
        width: number;
    }> = [];
    const occupiedRanges: Array<[number, number]> = [];

    if (width > 0) {
        const priorityEvents = [...events].sort((first, second) => {
            if (first.kind !== second.kind) return first.kind === 'holiday' ? -1 : 1;
            return first.start - second.start;
        });

        priorityEvents.forEach(event => {
            const { left, width: widthPercent } = positionFor(event.start, event.end);
            const spanPx = (widthPercent / 100) * width;
            const overlapsHoliday =
                event.kind === 'weekend' &&
                holidayEvents.some(holiday => event.start < holiday.end && event.end > holiday.start);
            if (overlapsHoliday) return;

            const label =
                event.kind === 'holiday' && event.nameKey
                    ? getHolidayName(event.nameKey, locale)
                    : copy.timeline.weekendName;
            const minWidth = Math.min(estimateTagWidth(label), width);
            const tagWidth = Math.min(width, Math.max(spanPx, minWidth));
            const center = ((left + widthPercent / 2) / 100) * width;
            const tagLeft = Math.min(width - tagWidth, Math.max(0, center - tagWidth / 2));
            const tagRight = tagLeft + tagWidth;
            const collides = occupiedRanges.some(
                ([occupiedLeft, occupiedRight]) => tagLeft < occupiedRight + 5 && tagRight > occupiedLeft - 5,
            );
            if (collides) return;

            occupiedRanges.push([tagLeft, tagRight]);
            placedTags.push({
                id: event.id,
                kind: event.kind,
                label,
                left: tagLeft,
                width: tagWidth,
            });
        });
    }

    const rangeLabel = copy.timeline.ariaLabel(
        formatLocalDateTime(viewStart, timeZone, locale),
        formatLocalDateTime(viewEnd, timeZone, locale),
    );

    const nowPercent = toPercent(now);
    const showNow = nowPercent >= 0 && nowPercent <= 100;
    const dragAnchorPercent =
        dragAnchorInstant !== null ? toPercent(dragAnchorInstant) : null;
    const showDragAnchor =
        dragAnchorPercent !== null && dragAnchorPercent >= 0 && dragAnchorPercent <= 100;
    const markerVisible = showNow || hoverFraction !== null || showDragAnchor;
    const hoverInstant =
        dragAnchorInstant !== null
            ? dragAnchorInstant
            : hoverFraction !== null
              ? viewStart + hoverFraction * viewDuration
              : null;
    const rawTagPercent =
        showDragAnchor && dragAnchorPercent !== null
            ? dragAnchorPercent
            : hoverFraction !== null
              ? hoverFraction * 100
              : nowPercent;

    let tagLeft = clampPercent(rawTagPercent);
    if (width > 0 && tagWidth > 0) {
        const rawLeftPx = (clampPercent(rawTagPercent) / 100) * width;
        const clampedLeftPx = Math.min(
            width - tagWidth / 2,
            Math.max(tagWidth / 2, rawLeftPx),
        );
        tagLeft = (clampedLeftPx / width) * 100;
    }

    useEffect(() => {
        const node = tagRef.current;
        if (!node) return;

        const update = () => setTagWidth(node.getBoundingClientRect().width);
        update();

        const observer = new ResizeObserver(update);
        observer.observe(node);
        return () => observer.disconnect();
    }, [markerVisible, locale]);

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        const node = viewportRef.current;
        if (!node || width <= 0) return;

        const rect = node.getBoundingClientRect();
        if (rect.width <= 0) return;
        const fraction = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));

        dragRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startOffset: panOffset,
        };
        // Anchor the hover pill to the timeline instant under the pointer so it
        // travels with the timeline content while panning instead of vanishing.
        setDragAnchorInstant(viewStart + fraction * viewDuration);
        setHoverFraction(null);
        setDragging(true);
        node.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        if (drag) {
            if (drag.pointerId !== event.pointerId || width <= 0) return;
            const deltaX = event.clientX - drag.startX;
            const deltaTime = (deltaX / width) * viewDuration;
            onPanOffsetChange(drag.startOffset - deltaTime);
            return;
        }

        if (event.pointerType === 'touch') return;
        const node = viewportRef.current;
        if (!node) return;
        const rect = node.getBoundingClientRect();
        if (rect.width <= 0) return;
        const fraction = (event.clientX - rect.left) / rect.width;
        setHoverFraction(Math.min(1, Math.max(0, fraction)));
    };

    const endDrag = (event: PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) return;

        dragRef.current = null;
        setDragging(false);
        setDragAnchorInstant(null);
        const node = viewportRef.current;
        if (node) {
            const rect = node.getBoundingClientRect();
            if (rect.width > 0 && event.type !== 'pointercancel') {
                const fraction = Math.min(
                    1,
                    Math.max(0, (event.clientX - rect.left) / rect.width),
                );
                setHoverFraction(fraction);
            } else {
                setHoverFraction(null);
            }
            if (node.hasPointerCapture(event.pointerId)) {
                node.releasePointerCapture(event.pointerId);
            }
        }
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const direction = event.key === 'ArrowLeft' ? -1 : 1;
        onPanOffsetChange(panOffset + direction * viewDuration * 0.25);
    };

    return (
        <div
            className={`${styles.timelineViewport} ${dragging ? styles.timelineViewportDragging : ''}`}
            ref={viewportRef}
            role="group"
            tabIndex={0}
            aria-label={`${rangeLabel}. ${copy.timeline.panLabel}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={() => {
                if (!dragRef.current) setHoverFraction(null);
            }}
            onKeyDown={handleKeyDown}
        >
            <div className={styles.eventSpanLayer} aria-hidden="true">
                {events.map(event => {
                    const { left, width: widthPercent } = positionFor(event.start, event.end);
                    if (widthPercent <= 0) return null;
                    return (
                        <span
                            key={event.id}
                            className={`${styles.eventSpan} ${event.kind === 'holiday' ? styles.eventSpanHoliday : styles.eventSpanWeekend}`}
                            style={{ left: `${left}%`, width: `${widthPercent}%` }}
                        />
                    );
                })}
            </div>

            <div className={styles.eventLayer} aria-hidden="true">
                {placedTags.map(tag => (
                    <span
                        key={tag.id}
                        className={`${styles.eventTag} ${tag.kind === 'holiday' ? styles.eventTagHoliday : styles.eventTagWeekend}`}
                        style={{ left: `${tag.left}px`, width: `${tag.width}px` }}
                        title={tag.label}
                    >
                        <span>{tag.label}</span>
                    </span>
                ))}
            </div>

            <div className={styles.bandLayer} aria-hidden="true">
                {segments.map(segment => {
                    const { left, width: widthPercent } = positionFor(segment.start, segment.end);
                    const pixelWidth = (widthPercent / 100) * width;
                    const labelKey = copy.timeline.legend[segment.rate];
                    const containsNow = segment.start <= now && segment.end >= now;
                    const labelCenter = left + widthPercent / 2;
                    const overlapsNow = containsNow && Math.abs(labelCenter - 50) < 10;
                    const showLabel = pixelWidth >= 62 && !overlapsNow;

                    return (
                        <div
                            key={`${segment.start}-${segment.rate}`}
                            className={`${styles.bandSegment} ${styles[`band_${segment.rate}`]}`}
                            style={{ left: `${left}%`, width: `${widthPercent}%` }}
                        >
                            {showLabel && (
                                <span className={`${styles.bandLabel} ${styles[`bandLabel_${segment.rate}`]}`}>
                                    {labelKey}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>

            <div className={styles.tickLayer} aria-hidden="true">
                {ticks.map(tick => {
                    const left = toPercent(tick.at);

                    return (
                        <div className={styles.tick} key={tick.at} style={{ left: `${left}%` }}>
                            <span className={styles.tickLine} />
                            <span className={styles.tickLabel}>
                                {formatTickLabel(tick.at, timeZone, locale, tick.kind)}
                            </span>
                        </div>
                    );
                })}
            </div>

            {markerVisible && (
                <div className={styles.nowMarker} aria-hidden="true">
                    <span
                        ref={tagRef}
                        className={`${styles.nowTag} ${hoverInstant !== null ? styles.nowTagHover : ''}`}
                        style={{ left: `${tagLeft}%` }}
                    >
                        {hoverInstant !== null
                            ? formatLocalHoverDateTime(hoverInstant, timeZone, locale)
                            : copy.timeline.now}
                    </span>
                    {showNow && (
                        <>
                            <span className={styles.nowLine} style={{ left: `${nowPercent}%` }} />
                            <span className={styles.nowDot} style={{ left: `${nowPercent}%` }} />
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

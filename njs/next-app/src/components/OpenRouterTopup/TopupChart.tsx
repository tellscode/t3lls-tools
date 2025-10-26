import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, PointerEvent as ReactPointerEvent } from 'react';
import {
    MIN_TOPUP,
    SWEET_SPOT_TOPUP,
    calculateTopup,
    formatCurrency,
} from '../../lib/openrouter-topup/calculator';
import type { TopupCalculation } from '../../lib/openrouter-topup/calculator';
import styles from './openrouter-topup.module.scss';

const VIEW_WIDTH = 760;
const VIEW_HEIGHT = 430;
const PLOT_LEFT = 68;
const PLOT_RIGHT = 734;
const PLOT_TOP = 46;
const PLOT_BOTTOM = 368;
const PLOT_WIDTH = PLOT_RIGHT - PLOT_LEFT;
const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;

const MIN_VIEW_SPAN_CENTS = 3;
const MIN_Y_SPAN = 0.01;
const ZOOM_SLIDER_STEPS = 1000;
const MAX_EXACT_SAMPLES = 6000;

type Axis = {
    min: number;
    max: number;
    ticks: number[];
};

type ChartSample = {
    amount: number;
    spend: number;
    credits: number;
    fee: number;
    vat: number;
    minimumFee: boolean;
    x: number;
    creditsY: number;
    feeTopY: number;
    totalY: number;
};

type RawChartSample = Omit<
    ChartSample,
    'x' | 'creditsY' | 'feeTopY' | 'totalY'
>;

type ChartView = {
    topupMin: number;
    topupMax: number;
    yMin: number;
    yMax: number;
};

type TopupChartProps = {
    calculation: TopupCalculation;
    vatRate: number;
    maxTopup: number;
};

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

function niceStep(raw: number): number {
    if (!Number.isFinite(raw) || raw <= 0) return 1;
    const exponent = Math.floor(Math.log10(raw));
    const fraction = raw / 10 ** exponent;
    let niceFraction = 10;
    if (fraction <= 1.5) niceFraction = 1;
    else if (fraction <= 2.25) niceFraction = 2;
    else if (fraction <= 3.5) niceFraction = 2.5;
    else if (fraction <= 7) niceFraction = 5;
    return niceFraction * 10 ** exponent;
}

function buildAxis(minValue: number, maxValue: number): Axis {
    const safeMin = Math.max(0, minValue);
    let safeMax = Math.max(safeMin, maxValue);
    if (!(safeMax > safeMin)) safeMax = safeMin + 1;

    const span = safeMax - safeMin;
    const step = niceStep(span / 5);
    const ticks: number[] = [Number(safeMin.toFixed(8))];
    const firstTick = Math.ceil((safeMin + step * 1e-7) / step) * step;

    for (let index = 0; index < 200; index += 1) {
        const value = firstTick + index * step;
        if (value > safeMax + 1e-9) break;
        if (value - safeMin <= step * 0.3) continue;
        const rounded = Number(value.toFixed(8));
        if (!ticks.some(tick => Math.abs(tick - rounded) < 1e-8)) {
            ticks.push(rounded);
        }
    }

    return { min: safeMin, max: safeMax, ticks };
}

/**
 * Eases the chart domain toward its target so larger top-ups expand the graph
 * continuously instead of snapping between hard axis buckets.
 */
function useSmoothMaxTopup(target: number): number {
    const [displayed, setDisplayed] = useState(target);
    const displayedRef = useRef(target);
    const targetRef = useRef(target);
    targetRef.current = target;

    useEffect(() => {
        const reduceMotion =
            typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (reduceMotion) {
            displayedRef.current = target;
            setDisplayed(target);
            return;
        }

        let frame = 0;
        let lastTime = performance.now();

        const tick = (now: number) => {
            const delta = Math.min(64, now - lastTime);
            lastTime = now;
            const current = displayedRef.current;
            const desired = targetRef.current;

            if (Math.abs(desired - current) < 0.01) {
                if (current !== desired) {
                    displayedRef.current = desired;
                    setDisplayed(desired);
                }
                return;
            }

            const factor = 1 - Math.exp(-delta / 135);
            let next = current + (desired - current) * factor;
            if (Math.abs(desired - next) < 0.02) next = desired;

            displayedRef.current = next;
            setDisplayed(next);
            frame = requestAnimationFrame(tick);
        };

        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [target]);

    return displayed;
}

function formatTick(value: number, span: number): string {
    const precision = span < 1 ? 3 : 2;
    const rounded = Number(value.toFixed(precision));
    if (precision === 2 && Number.isInteger(rounded)) {
        return `$${rounded.toLocaleString('en-US')}`;
    }
    return `$${rounded.toLocaleString('en-US', {
        minimumFractionDigits: precision === 2 ? 2 : 0,
        maximumFractionDigits: precision,
    })}`;
}

function buildSamples(
    minCents: number,
    maxCents: number,
    vatRate: number,
): RawChartSample[] {
    const span = maxCents - minCents;
    const stride =
        span > MAX_EXACT_SAMPLES ? Math.ceil(span / MAX_EXACT_SAMPLES) : 1;
    const cents: number[] = [];

    for (let cent = minCents; cent <= maxCents; cent += stride) {
        cents.push(cent);
    }
    if (cents[cents.length - 1] !== maxCents) {
        cents.push(maxCents);
    }

    if (stride > 1) {
        const sweetCents = Math.round(SWEET_SPOT_TOPUP * 100);
        [sweetCents, sweetCents + 1].forEach(important => {
            if (
                important >= minCents &&
                important <= maxCents &&
                !cents.includes(important)
            ) {
                cents.push(important);
            }
        });
        cents.sort((a, b) => a - b);
    }

    return cents.map(cent => {
        const result = calculateTopup(cent / 100, vatRate);
        return {
            amount: cent / 100,
            spend: result.totalSpend,
            credits: result.credits,
            fee: result.fee,
            vat: result.vat,
            minimumFee: result.feeIsMinimum,
        };
    });
}

function pointsToPath(points: Array<{ x: number; y: number }>): string {
    if (!points.length) return '';
    return points
        .map(
            (point, index) =>
                `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`,
        )
        .join(' ');
}

function closedAreaPath(
    topLine: Array<{ x: number; y: number }>,
    bottomLine: Array<{ x: number; y: number }>,
): string {
    if (!topLine.length || !bottomLine.length) return '';
    const forward = pointsToPath(topLine);
    const backward = pointsToPath([...bottomLine].reverse()).replace(/^M/, 'L');
    return `${forward} ${backward} Z`;
}

function mapPoint(spend: number, value: number, xAxis: Axis, yAxis: Axis) {
    const xProgress = (spend - xAxis.min) / (xAxis.max - xAxis.min);
    const yProgress = (value - yAxis.min) / (yAxis.max - yAxis.min);
    return {
        x: PLOT_LEFT + xProgress * PLOT_WIDTH,
        y: PLOT_BOTTOM - yProgress * PLOT_HEIGHT,
    };
}

function spendToTopup(
    spend: number,
    vatRate: number,
    minCents: number,
    maxCents: number,
): number {
    let low = minCents;
    let high = maxCents;
    while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        const candidate = calculateTopup(mid / 100, vatRate).totalSpend;
        if (candidate <= spend + 1e-9) low = mid;
        else high = mid - 1;
    }
    return low / 100;
}

export default function TopupChart({
    calculation,
    vatRate,
    maxTopup,
}: TopupChartProps) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const [view, setView] = useState<ChartView | null>(null);
    const smoothMaxTopup = useSmoothMaxTopup(maxTopup);
    const svgRef = useRef<SVGSVGElement>(null);
    const wheelHandlerRef = useRef<(event: WheelEvent) => void>(() => {});
    const lastPointerYRef = useRef<number | null>(null);
    const dragRef = useRef<{
        pointerId: number;
        startX: number;
        startY: number;
        bounds: DOMRect;
        startMinC: number;
        startMaxC: number;
        startYMin: number;
        startYMax: number;
    } | null>(null);

    const fullMinC = Math.round(MIN_TOPUP * 100);
    const fullMaxC = Math.max(
        fullMinC + MIN_VIEW_SPAN_CENTS,
        Math.round(smoothMaxTopup * 100),
    );
    const fullMin = fullMinC / 100;
    const fullMax = fullMaxC / 100;
    const fullYMax = calculateTopup(fullMax, vatRate).totalSpend * 1.02;

    const normalizeNextView = (
        nextMinC: number,
        nextMaxC: number,
        nextYMin: number,
        nextYMax: number,
    ): ChartView | null => {
        let minC = Math.round(nextMinC);
        let maxC = Math.round(nextMaxC);
        if (maxC - minC < MIN_VIEW_SPAN_CENTS) {
            const center = (minC + maxC) / 2;
            minC = Math.round(center - MIN_VIEW_SPAN_CENTS / 2);
            maxC = minC + MIN_VIEW_SPAN_CENTS;
        }
        if (minC < fullMinC) {
            maxC += fullMinC - minC;
            minC = fullMinC;
        }
        if (maxC > fullMaxC) {
            minC -= maxC - fullMaxC;
            maxC = fullMaxC;
        }
        minC = clamp(minC, fullMinC, fullMaxC - MIN_VIEW_SPAN_CENTS);
        maxC = clamp(maxC, minC + MIN_VIEW_SPAN_CENTS, fullMaxC);

        let yMin = clamp(Math.min(nextYMin, nextYMax), 0, fullYMax);
        let yMax = clamp(Math.max(nextYMin, nextYMax), 0, fullYMax);
        if (yMax - yMin < MIN_Y_SPAN) {
            const center = (yMin + yMax) / 2;
            yMin = center - MIN_Y_SPAN / 2;
            yMax = center + MIN_Y_SPAN / 2;
            if (yMin < 0) {
                yMin = 0;
                yMax = MIN_Y_SPAN;
            }
            if (yMax > fullYMax) {
                yMax = fullYMax;
                yMin = Math.max(0, fullYMax - MIN_Y_SPAN);
            }
        }

        const isFull =
            minC <= fullMinC &&
            maxC >= fullMaxC &&
            yMin <= 1e-6 &&
            yMax >= fullYMax - 1e-6;
        if (isFull) return null;
        return {
            topupMin: minC / 100,
            topupMax: maxC / 100,
            yMin,
            yMax,
        };
    };

    const activeView = view
        ? normalizeNextView(
              Math.round(view.topupMin * 100),
              Math.round(view.topupMax * 100),
              view.yMin,
              view.yMax,
          )
        : null;
    const viewMinC = activeView
        ? Math.round(activeView.topupMin * 100)
        : fullMinC;
    const viewMaxC = activeView
        ? Math.round(activeView.topupMax * 100)
        : fullMaxC;
    const viewYMin = activeView ? activeView.yMin : 0;
    const viewYMax = activeView ? activeView.yMax : fullYMax;

    const geometry = useMemo(() => {
        const rawSamples = buildSamples(viewMinC, viewMaxC, vatRate);
        const minSpend = rawSamples[0]?.spend ?? calculateTopup(MIN_TOPUP, vatRate).totalSpend;
        const maxSpend =
            rawSamples[rawSamples.length - 1]?.spend ?? minSpend;
        const xAxis = buildAxis(minSpend, maxSpend);
        const yAxis = buildAxis(viewYMin, viewYMax);

        const samples: ChartSample[] = rawSamples.map(sample => {
            const base = mapPoint(sample.spend, sample.credits, xAxis, yAxis);
            const feeTop = mapPoint(
                sample.spend,
                sample.credits + sample.fee,
                xAxis,
                yAxis,
            );
            const total = mapPoint(sample.spend, sample.spend, xAxis, yAxis);
            return {
                ...sample,
                x: base.x,
                creditsY: base.y,
                feeTopY: feeTop.y,
                totalY: total.y,
            };
        });

        const creditsPoints = samples.map(sample => ({
            x: sample.x,
            y: sample.creditsY,
        }));
        const feeTopPoints = samples.map(sample => ({
            x: sample.x,
            y: sample.feeTopY,
        }));
        const totalPoints = samples.map(sample => ({
            x: sample.x,
            y: sample.totalY,
        }));

        const firstX = samples[0]?.x ?? PLOT_LEFT;
        const lastX = samples[samples.length - 1]?.x ?? PLOT_RIGHT;

        const creditsArea = closedAreaPath(creditsPoints, [
            { x: firstX, y: PLOT_BOTTOM },
            { x: lastX, y: PLOT_BOTTOM },
        ]);
        const feeBand = closedAreaPath(feeTopPoints, creditsPoints);
        const vatBand = closedAreaPath(totalPoints, feeTopPoints);

        const creditsLine = pointsToPath(creditsPoints);
        const feeLine = pointsToPath(feeTopPoints);
        const totalLine = pointsToPath(totalPoints);

        const sweetResult = calculateTopup(SWEET_SPOT_TOPUP, vatRate);
        const sweetPoint = mapPoint(
            sweetResult.totalSpend,
            sweetResult.credits,
            xAxis,
            yAxis,
        );
        const sweetVisible =
            sweetResult.totalSpend >= xAxis.min - 1e-9 &&
            sweetResult.totalSpend <= xAxis.max + 1e-9 &&
            sweetResult.credits >= yAxis.min - 1e-9 &&
            sweetResult.credits <= yAxis.max + 1e-9;

        const currentPoint = mapPoint(
            calculation.totalSpend,
            calculation.credits,
            xAxis,
            yAxis,
        );
        const currentFeeTopPoint = mapPoint(
            calculation.totalSpend,
            calculation.credits + calculation.fee,
            xAxis,
            yAxis,
        );
        const currentTotalPoint = mapPoint(
            calculation.totalSpend,
            calculation.totalSpend,
            xAxis,
            yAxis,
        );
        const currentVisible =
            calculation.totalSpend >= xAxis.min - 1e-9 &&
            calculation.totalSpend <= xAxis.max + 1e-9 &&
            calculation.credits >= yAxis.min - 1e-9 &&
            calculation.credits <= yAxis.max + 1e-9;

        const minFeeZoneWidth = Math.min(
            PLOT_WIDTH,
            Math.max(0, sweetPoint.x - PLOT_LEFT),
        );

        return {
            xAxis,
            yAxis,
            samples,
            creditsArea,
            feeBand,
            vatBand,
            creditsLine,
            feeLine,
            totalLine,
            sweetResult,
            sweetPoint,
            sweetVisible,
            minFeeZoneWidth,
            currentPoint,
            currentFeeTopPoint,
            currentTotalPoint,
            currentVisible,
        };
    }, [
        calculation.credits,
        calculation.fee,
        calculation.totalSpend,
        vatRate,
        viewMinC,
        viewMaxC,
        viewYMin,
        viewYMax,
    ]);

    const hovered =
        hoveredIndex === null ? null : geometry.samples[hoveredIndex] ?? null;
    const minFeeZoneActive = hovered !== null && hovered.minimumFee;

    const fullSpanCents = fullMaxC - fullMinC;
    const maxZoom = Math.max(1, fullSpanCents / MIN_VIEW_SPAN_CENTS);
    const visibleSpanCents = Math.max(
        MIN_VIEW_SPAN_CENTS,
        viewMaxC - viewMinC,
    );
    const zoomFactor = fullSpanCents / visibleSpanCents;
    const zoomSliderValue =
        maxZoom > 1
            ? Math.round(
                  (Math.log(zoomFactor) / Math.log(maxZoom)) * ZOOM_SLIDER_STEPS,
              )
            : 0;
    const canZoomIn = visibleSpanCents > MIN_VIEW_SPAN_CENTS;
    const canZoomOut = activeView !== null;

    const zoomAt = (
        factor: number,
        anchorTopup: number,
        anchorY: number,
    ) => {
        const xMin = viewMinC / 100;
        const xMax = viewMaxC / 100;
        const xSpan = xMax - xMin;
        const desiredXSpan = clamp(
            xSpan / factor,
            MIN_VIEW_SPAN_CENTS / 100,
            fullSpanCents / 100,
        );
        const xFactor = xSpan / desiredXSpan;
        const xAnchor = clamp(anchorTopup, xMin, xMax);
        const nextXMin = xAnchor - (xAnchor - xMin) / xFactor;
        const nextXMax = xAnchor + (xMax - xAnchor) / xFactor;

        const ySpan = viewYMax - viewYMin;
        const desiredYSpan = clamp(ySpan / factor, MIN_Y_SPAN, fullYMax);
        const yFactor = ySpan / desiredYSpan;
        const yAnchor = clamp(anchorY, viewYMin, viewYMax);
        const nextYMin = yAnchor - (yAnchor - viewYMin) / yFactor;
        const nextYMax = yAnchor + (viewYMax - yAnchor) / yFactor;

        setView(
            normalizeNextView(
                nextXMin * 100,
                nextXMax * 100,
                nextYMin,
                nextYMax,
            ),
        );
    };

    const nearestBoundaryValue = (
        topup: number,
        pointerValue: number,
    ): number => {
        const result = calculateTopup(topup, vatRate);
        const candidates = [
            result.credits,
            result.credits + result.fee,
            result.totalSpend,
        ];
        return candidates.reduce((best, value) =>
            Math.abs(value - pointerValue) < Math.abs(best - pointerValue)
                ? value
                : best,
        );
    };

    const controlAnchorY = (anchorTopup: number): number => {
        if (lastPointerYRef.current !== null) {
            const pointerValue =
                viewYMin +
                (1 - lastPointerYRef.current) * (viewYMax - viewYMin);
            return nearestBoundaryValue(anchorTopup, pointerValue);
        }
        if (activeView) return (viewYMin + viewYMax) / 2;
        return calculateTopup(anchorTopup, vatRate).totalSpend;
    };

    const handleZoomStep = (factor: number) => {
        const centerTopup = (viewMinC + viewMaxC) / 200;
        zoomAt(factor, centerTopup, controlAnchorY(centerTopup));
    };

    const handleZoomSlider = (event: ChangeEvent<HTMLInputElement>) => {
        const t = Number(event.target.value) / ZOOM_SLIDER_STEPS;
        const targetFactor = maxZoom ** t;
        const currentFactor = fullSpanCents / visibleSpanCents;
        const relativeFactor = targetFactor / currentFactor;
        if (Math.abs(relativeFactor - 1) < 1e-4) return;
        const centerTopup = (viewMinC + viewMaxC) / 200;
        zoomAt(relativeFactor, centerTopup, controlAnchorY(centerTopup));
    };

    const handleResetZoom = () => {
        setView(null);
        setHoveredIndex(null);
        lastPointerYRef.current = null;
    };

    const updateHover = (
        svg: SVGSVGElement,
        clientX: number,
        clientY: number,
    ) => {
        const bounds = svg.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        const svgX = ((clientX - bounds.left) / bounds.width) * VIEW_WIDTH;
        const svgY = ((clientY - bounds.top) / bounds.height) * VIEW_HEIGHT;
        if (
            svgX < PLOT_LEFT - 10 ||
            svgX > PLOT_RIGHT + 10 ||
            svgY < PLOT_TOP - 10 ||
            svgY > PLOT_BOTTOM + 10
        ) {
            setHoveredIndex(null);
            return;
        }
        if (svgY >= PLOT_TOP && svgY <= PLOT_BOTTOM) {
            lastPointerYRef.current = (svgY - PLOT_TOP) / PLOT_HEIGHT;
        }

        let nearestIndex = 0;
        let nearestDistance = Number.POSITIVE_INFINITY;
        geometry.samples.forEach((sample, index) => {
            const distance = Math.abs(sample.x - svgX);
            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearestIndex = index;
            }
        });
        setHoveredIndex(nearestIndex);
    };

    const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
        if (event.button !== 0 || !activeView) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            bounds,
            startMinC: viewMinC,
            startMaxC: viewMaxC,
            startYMin: viewYMin,
            startYMax: viewYMax,
        };
        setHoveredIndex(null);
    };

    const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
        const drag = dragRef.current;
        if (drag && drag.pointerId === event.pointerId) {
            const dxSvg = ((event.clientX - drag.startX) / drag.bounds.width) * VIEW_WIDTH;
            const dySvg = ((event.clientY - drag.startY) / drag.bounds.height) * VIEW_HEIGHT;
            const dxCents = -(dxSvg / PLOT_WIDTH) * (drag.startMaxC - drag.startMinC);
            const yDelta =
                (dySvg / PLOT_HEIGHT) * (drag.startYMax - drag.startYMin);
            setView(
                normalizeNextView(
                    drag.startMinC + dxCents,
                    drag.startMaxC + dxCents,
                    drag.startYMin + yDelta,
                    drag.startYMax + yDelta,
                ),
            );
            return;
        }
        updateHover(event.currentTarget, event.clientX, event.clientY);
    };

    const handlePointerEnd = (event: ReactPointerEvent<SVGSVGElement>) => {
        const drag = dragRef.current;
        if (drag && drag.pointerId === event.pointerId) {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId);
            }
            dragRef.current = null;
        }
    };

    wheelHandlerRef.current = (event: WheelEvent) => {
        const svg = svgRef.current;
        if (!svg) return;
        const bounds = svg.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        const svgX = ((event.clientX - bounds.left) / bounds.width) * VIEW_WIDTH;
        const svgY = ((event.clientY - bounds.top) / bounds.height) * VIEW_HEIGHT;
        if (
            svgX < PLOT_LEFT ||
            svgX > PLOT_RIGHT ||
            svgY < PLOT_TOP ||
            svgY > PLOT_BOTTOM
        ) {
            return;
        }
        event.preventDefault();
        const xFraction = (svgX - PLOT_LEFT) / PLOT_WIDTH;
        const yFraction = (svgY - PLOT_TOP) / PLOT_HEIGHT;
        lastPointerYRef.current = yFraction;

        const spend =
            geometry.xAxis.min +
            xFraction * (geometry.xAxis.max - geometry.xAxis.min);
        const anchorTopup = spendToTopup(
            spend,
            vatRate,
            fullMinC,
            fullMaxC,
        );
        const pointerValue =
            viewYMin + (1 - yFraction) * (viewYMax - viewYMin);
        const anchorY = nearestBoundaryValue(anchorTopup, pointerValue);
        const factor = clamp(Math.exp(-event.deltaY * 0.0018), 0.55, 1.8);
        if (Math.abs(factor - 1) < 0.001) return;
        zoomAt(factor, anchorTopup, anchorY);
    };

    useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return;
        const listener = (event: WheelEvent) => wheelHandlerRef.current(event);
        svg.addEventListener('wheel', listener, { passive: false });
        return () => svg.removeEventListener('wheel', listener);
    }, []);

    useEffect(() => {
        setView(null);
        lastPointerYRef.current = null;
    }, [vatRate]);

    const calloutWidth = 208;
    const calloutHeight = 43;
    const calloutX = Math.min(
        PLOT_RIGHT - calloutWidth - 8,
        Math.max(PLOT_LEFT + 8, geometry.sweetPoint.x + 14),
    );
    const calloutY = Math.max(
        PLOT_TOP + 6,
        geometry.sweetPoint.y - calloutHeight - 16,
    );

    const currentPointMatchesSweetSpot =
        Math.abs(calculation.topup - SWEET_SPOT_TOPUP) < 0.005;
    const currentTone = calculation.belowSweetSpot
        ? styles.currentDotFloor
        : styles.currentDotOptimal;

    const tooltipLeft = hovered
        ? Math.min(78, Math.max(22, (hovered.x / VIEW_WIDTH) * 100))
        : 50;
    const tooltipTop = hovered
        ? Math.min(94, Math.max(6, (hovered.creditsY / VIEW_HEIGHT) * 100))
        : 50;
    const tooltipAbove = hovered
        ? hovered.creditsY > PLOT_TOP + 112
        : true;

    const xSpan = geometry.xAxis.max - geometry.xAxis.min;
    const ySpan = geometry.yAxis.max - geometry.yAxis.min;
    const showSampleDots = geometry.samples.length <= 48;

    return (
        <div className={styles.chartViewport}>
            <div className={styles.chartToolbar}>
                <div className={styles.zoomControls} role="group" aria-label="Graph zoom">
                    <button
                        type="button"
                        className={styles.zoomButton}
                        onClick={() => handleZoomStep(1 / 1.6)}
                        disabled={!canZoomOut}
                        aria-label="Zoom out"
                    >
                        −
                    </button>
                    <input
                        className={styles.zoomSlider}
                        type="range"
                        min={0}
                        max={ZOOM_SLIDER_STEPS}
                        step={1}
                        value={zoomSliderValue}
                        onChange={handleZoomSlider}
                        aria-label="Graph zoom level"
                    />
                    <button
                        type="button"
                        className={styles.zoomButton}
                        onClick={() => handleZoomStep(1.6)}
                        disabled={!canZoomIn}
                        aria-label="Zoom in"
                    >
                        +
                    </button>
                </div>
                <span className={styles.zoomReadout}>
                    {formatCurrency(viewMinC / 100)} – {formatCurrency(viewMaxC / 100)}
                </span>
                <button
                    type="button"
                    className={styles.zoomReset}
                    onClick={handleResetZoom}
                    disabled={!canZoomOut}
                >
                    Reset
                </button>
            </div>

            <div className={styles.chartScroller}>
                <div className={styles.chartCanvas}>
                    <svg
                        ref={svgRef}
                        className={`${styles.chartSvg} ${
                            activeView ? styles.chartSvgZoomed : ''
                        }`}
                        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
                        role="img"
                        aria-labelledby="topup-chart-title topup-chart-desc"
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerEnd}
                        onPointerCancel={handlePointerEnd}
                        onPointerLeave={() => {
                            if (!dragRef.current) setHoveredIndex(null);
                        }}
                    >
                        <title id="topup-chart-title">Stacked credits, card fee, and VAT versus money spent</title>
                        <desc id="topup-chart-desc">
                            A stacked graph starting at the {formatCurrency(MIN_TOPUP)} minimum top-up,
                            showing OpenRouter credits received on the bottom layer, card fee in the middle
                            layer, and VAT on the top layer against total card spend. Every one-cent top-up
                            is plotted with its rounded card fee and VAT. The sweet spot is a{' '}
                            {formatCurrency(SWEET_SPOT_TOPUP)} top-up costing{' '}
                            {formatCurrency(geometry.sweetResult.totalSpend)} at the selected VAT rate. The
                            minimum-fee zone turns red when hovered. Scroll to zoom and drag to pan.
                        </desc>

                        <defs>
                            <linearGradient id="creditsFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#c8ff00" stopOpacity="0.2" />
                                <stop offset="100%" stopColor="#7624f4" stopOpacity="0.06" />
                            </linearGradient>
                            <linearGradient id="creditsLine" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor="#a78bff" />
                                <stop offset="100%" stopColor="#c8ff00" />
                            </linearGradient>
                            <linearGradient id="feeFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#ff6849" stopOpacity="0.42" />
                                <stop offset="100%" stopColor="#ff6849" stopOpacity="0.22" />
                            </linearGradient>
                            <linearGradient id="vatFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#4f86ff" stopOpacity="0.36" />
                                <stop offset="100%" stopColor="#035ade" stopOpacity="0.22" />
                            </linearGradient>
                            <linearGradient id="plotWash" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#7624f4" stopOpacity="0.1" />
                                <stop offset="100%" stopColor="#7624f4" stopOpacity="0" />
                            </linearGradient>
                            <clipPath id="plotClip">
                                <rect
                                    x={PLOT_LEFT}
                                    y={PLOT_TOP}
                                    width={PLOT_WIDTH}
                                    height={PLOT_HEIGHT}
                                    rx="10"
                                />
                            </clipPath>
                            <filter id="lineGlow" x="-20%" y="-20%" width="140%" height="140%">
                                <feGaussianBlur stdDeviation="3.5" result="blur" />
                                <feMerge>
                                    <feMergeNode in="blur" />
                                    <feMergeNode in="SourceGraphic" />
                                </feMerge>
                            </filter>
                        </defs>

                        {/* Axis titles */}
                        <text className={styles.axisTitle} x={PLOT_LEFT} y="24">
                            Credits + stacked fee + VAT (USD)
                        </text>
                        <text
                            className={styles.axisTitle}
                            x={(PLOT_LEFT + PLOT_RIGHT) / 2}
                            y={VIEW_HEIGHT - 12}
                            textAnchor="middle"
                        >
                            Money spent — total card charge incl. fee + VAT (USD)
                        </text>

                        {/* Plot background */}
                        <rect
                            className={styles.plotBackground}
                            x={PLOT_LEFT}
                            y={PLOT_TOP}
                            width={PLOT_WIDTH}
                            height={PLOT_HEIGHT}
                            rx="10"
                        />
                        <rect
                            x={PLOT_LEFT}
                            y={PLOT_TOP}
                            width={PLOT_WIDTH}
                            height={PLOT_HEIGHT}
                            rx="10"
                            fill="url(#plotWash)"
                        />

                        {/* Horizontal grid + y labels */}
                        {geometry.yAxis.ticks.map(tick => {
                            const y =
                                PLOT_BOTTOM -
                                ((tick - geometry.yAxis.min) /
                                    (geometry.yAxis.max - geometry.yAxis.min)) *
                                    PLOT_HEIGHT;
                            return (
                                <g key={`y-${tick}`}>
                                    <line
                                        className={styles.gridLine}
                                        x1={PLOT_LEFT}
                                        x2={PLOT_RIGHT}
                                        y1={y}
                                        y2={y}
                                    />
                                    <text
                                        className={styles.tickLabel}
                                        x={PLOT_LEFT - 12}
                                        y={y + 3.5}
                                        textAnchor="end"
                                    >
                                        {formatTick(tick, ySpan)}
                                    </text>
                                </g>
                            );
                        })}

                        {/* Vertical grid + x labels */}
                        {geometry.xAxis.ticks.map((tick, index) => {
                            const x =
                                PLOT_LEFT +
                                ((tick - geometry.xAxis.min) /
                                    (geometry.xAxis.max - geometry.xAxis.min)) *
                                    PLOT_WIDTH;
                            const isFirst = index === 0;
                            return (
                                <g key={`x-${tick}`}>
                                    <line
                                        className={styles.gridLine}
                                        x1={x}
                                        x2={x}
                                        y1={PLOT_TOP}
                                        y2={PLOT_BOTTOM}
                                    />
                                    <text
                                        className={styles.tickLabel}
                                        x={isFirst ? PLOT_LEFT + 2 : x}
                                        y={PLOT_BOTTOM + 21}
                                        textAnchor={isFirst ? 'start' : 'middle'}
                                    >
                                        {formatTick(tick, xSpan)}
                                    </text>
                                </g>
                            );
                        })}

                        <g clipPath="url(#plotClip)">
                            {/* Stacked layers: credits (bottom), fee (middle), VAT (top) */}
                            {geometry.creditsArea && (
                                <path className={styles.creditsArea} d={geometry.creditsArea} />
                            )}
                            {geometry.feeBand && (
                                <path className={styles.feeBand} d={geometry.feeBand} />
                            )}
                            {geometry.vatBand && (
                                <path className={styles.vatBand} d={geometry.vatBand} />
                            )}

                            {/* Minimum-fee zone highlight */}
                            <rect
                                className={`${styles.minFeeZone} ${
                                    minFeeZoneActive ? styles.minFeeZoneActive : ''
                                }`}
                                x={PLOT_LEFT}
                                y={PLOT_TOP}
                                width={geometry.minFeeZoneWidth}
                                height={PLOT_HEIGHT}
                            />
                            {geometry.minFeeZoneWidth > 112 && (
                                <text
                                    className={`${styles.minFeeZoneLabel} ${
                                        minFeeZoneActive ? styles.minFeeZoneLabelActive : ''
                                    }`}
                                    x={PLOT_LEFT + 12}
                                    y={PLOT_TOP + 18}
                                >
                                    MINIMUM FEE ZONE
                                </text>
                            )}

                            {/* Stacked boundary lines */}
                            {geometry.feeLine && (
                                <path className={styles.feeLine} d={geometry.feeLine} />
                            )}
                            {geometry.totalLine && (
                                <path className={styles.totalLine} d={geometry.totalLine} />
                            )}
                            {geometry.creditsLine && (
                                <path
                                    className={styles.creditsLine}
                                    d={geometry.creditsLine}
                                    filter="url(#lineGlow)"
                                />
                            )}

                            {/* Exact cent samples when zoomed in */}
                            {showSampleDots &&
                                geometry.samples.map((sample, index) => (
                                    <g key={`sample-${index}`} pointerEvents="none">
                                        <circle
                                            className={`${styles.sampleDot} ${styles.sampleDotTotal}`}
                                            cx={sample.x}
                                            cy={sample.totalY}
                                            r="1.7"
                                        />
                                        <circle
                                            className={`${styles.sampleDot} ${styles.sampleDotFee}`}
                                            cx={sample.x}
                                            cy={sample.feeTopY}
                                            r="1.7"
                                        />
                                        <circle
                                            className={`${styles.sampleDot} ${styles.sampleDotCredits}`}
                                            cx={sample.x}
                                            cy={sample.creditsY}
                                            r="2.2"
                                        />
                                    </g>
                                ))}

                            {/* Current top-up: fee and VAT stacked on top of credits */}
                            <line
                                className={styles.currentFeeStack}
                                x1={geometry.currentPoint.x}
                                x2={geometry.currentPoint.x}
                                y1={geometry.currentPoint.y}
                                y2={geometry.currentFeeTopPoint.y}
                            />
                            <line
                                className={styles.currentVatStack}
                                x1={geometry.currentPoint.x}
                                x2={geometry.currentPoint.x}
                                y1={geometry.currentFeeTopPoint.y}
                                y2={geometry.currentTotalPoint.y}
                            />
                        </g>

                        {/* Sweet spot callout */}
                        {geometry.sweetVisible && (
                            <>
                                <line
                                    className={styles.calloutLeader}
                                    x1={geometry.sweetPoint.x}
                                    y1={geometry.sweetPoint.y - 8}
                                    x2={calloutX + 18}
                                    y2={calloutY + calloutHeight}
                                />
                                <g>
                                    <rect
                                        className={styles.calloutBox}
                                        x={calloutX}
                                        y={calloutY}
                                        width={calloutWidth}
                                        height={calloutHeight}
                                        rx="9"
                                    />
                                    <text
                                        className={styles.calloutEyebrow}
                                        x={calloutX + 12}
                                        y={calloutY + 16}
                                    >
                                        SWEET SPOT
                                    </text>
                                    <text
                                        className={styles.calloutValue}
                                        x={calloutX + 12}
                                        y={calloutY + 32}
                                    >
                                        {formatCurrency(SWEET_SPOT_TOPUP)} top-up · {formatCurrency(geometry.sweetResult.totalSpend)} total
                                    </text>
                                </g>
                                <circle
                                    className={styles.sweetHalo}
                                    cx={geometry.sweetPoint.x}
                                    cy={geometry.sweetPoint.y}
                                    r="12"
                                />
                                <circle
                                    className={styles.sweetDot}
                                    cx={geometry.sweetPoint.x}
                                    cy={geometry.sweetPoint.y}
                                    r="5.5"
                                />
                            </>
                        )}

                        {/* Current input marker */}
                        {!currentPointMatchesSweetSpot && geometry.currentVisible && (
                            <>
                                <circle
                                    className={`${styles.currentHalo} ${currentTone}`}
                                    cx={geometry.currentPoint.x}
                                    cy={geometry.currentPoint.y}
                                    r="10"
                                />
                                <circle
                                    className={`${styles.currentDot} ${currentTone}`}
                                    cx={geometry.currentPoint.x}
                                    cy={geometry.currentPoint.y}
                                    r="4.5"
                                />
                            </>
                        )}

                        {/* Hover crosshair + point */}
                        {hovered && (
                            <g pointerEvents="none">
                                <line
                                    className={`${styles.hoverLine} ${
                                        hovered.minimumFee ? styles.hoverLineMinFee : ''
                                    }`}
                                    x1={hovered.x}
                                    x2={hovered.x}
                                    y1={PLOT_TOP}
                                    y2={PLOT_BOTTOM}
                                />
                                <circle
                                    className={`${styles.hoverDot} ${
                                        hovered.minimumFee ? styles.hoverDotMinFee : ''
                                    }`}
                                    cx={hovered.x}
                                    cy={hovered.creditsY}
                                    r="4"
                                />
                            </g>
                        )}
                    </svg>

                    {hovered && (
                        <div
                            className={`${styles.chartTooltip} ${
                                hovered.minimumFee ? styles.chartTooltipMinFee : ''
                            }`}
                            style={{
                                left: `${tooltipLeft}%`,
                                top: `${tooltipTop}%`,
                                transform: tooltipAbove
                                    ? 'translate(-50%, calc(-100% - 12px))'
                                    : 'translate(-50%, 12px)',
                            }}
                        >
                            <span>{formatCurrency(hovered.spend)} total spend</span>
                            <strong>{formatCurrency(hovered.credits)} in credits</strong>
                            <div className={styles.tooltipBreakdown}>
                                <span>
                                    <i className={styles.tooltipDotFee} />
                                    Card fee <b>{formatCurrency(hovered.fee)}</b>
                                </span>
                                <span>
                                    <i className={styles.tooltipDotVat} />
                                    VAT <b>{formatCurrency(hovered.vat)}</b>
                                </span>
                            </div>
                            <small
                                className={
                                    hovered.minimumFee
                                        ? styles.tooltipZoneMinFee
                                        : styles.tooltipZoneOptimalFee
                                }
                            >
                                {hovered.minimumFee
                                    ? 'Minimum-fee zone'
                                    : 'Optimal 5.5% fee zone'}
                            </small>
                        </div>
                    )}
                </div>
            </div>

            <div className={styles.chartLegend}>
                <span className={styles.legendItem}>
                    <span className={`${styles.legendSwatch} ${styles.legendCredits}`} />
                    Credits received
                </span>
                <span className={styles.legendItem}>
                    <span className={`${styles.legendSwatch} ${styles.legendFee}`} />
                    Card fee
                </span>
                <span className={styles.legendItem}>
                    <span className={`${styles.legendSwatch} ${styles.legendVat}`} />
                    VAT
                </span>
                <span className={styles.legendItem}>
                    <span className={`${styles.legendSwatch} ${styles.legendSweet}`} />
                    Sweet spot
                </span>
                <span className={styles.legendItem}>
                    <span className={`${styles.legendSwatch} ${styles.legendCurrent}`} />
                    Your top-up
                </span>
            </div>
            <p className={styles.chartNote}>
                Stacked bands show where your card charge goes: top-up credits on the bottom, the card fee
                in the middle, and VAT on top. Every one-cent top-up is plotted with its rounded fee and
                VAT. Scroll over the graph to zoom in, drag to pan, and hover any point for the exact
                breakdown. The minimum-fee zone turns red when hovered.
            </p>
        </div>
    );
}

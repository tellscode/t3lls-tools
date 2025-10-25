import {
    MIN_HALF_SPAN,
    getMaxHalfSpan,
    halfSpanToZoomValue,
    zoomValueToHalfSpan,
} from '../../lib/deepseek-peak/timeline';
import type { Copy } from '../../lib/deepseek-peak/types';
import styles from './deepseek-peak.module.scss';

type ZoomControlsProps = {
    halfSpan: number;
    defaultHalfSpan: number;
    canReset: boolean;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onSliderChange: (halfSpan: number) => void;
    onReset: () => void;
    copy: Copy;
};

function MinusIcon() {
    return (
        <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8h9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
    );
}

function PlusIcon() {
    return (
        <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8h9M8 3.5v9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
    );
}

function ResetIcon() {
    return (
        <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.2 8a4.8 4.8 0 1 0 1.55-3.55L3.2 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M3.1 3.1V6h2.9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

export default function ZoomControls({
    halfSpan,
    defaultHalfSpan,
    canReset,
    onZoomIn,
    onZoomOut,
    onSliderChange,
    onReset,
    copy,
}: ZoomControlsProps) {
    const maxHalfSpan = getMaxHalfSpan(defaultHalfSpan);
    const sliderValue = halfSpanToZoomValue(halfSpan, defaultHalfSpan);
    const canZoomIn = halfSpan > MIN_HALF_SPAN * 1.005;
    const canZoomOut = halfSpan < maxHalfSpan * 0.995;

    return (
        <div className={styles.controls} role="group" aria-label={copy.controls.groupLabel}>
            <button
                type="button"
                className={styles.controlButton}
                onClick={onZoomOut}
                disabled={!canZoomOut}
                aria-label={copy.controls.zoomOut}
                title={copy.controls.zoomOut}
            >
                <MinusIcon />
            </button>

            <input
                className={styles.zoomSlider}
                type="range"
                min={0}
                max={1000}
                step={1}
                value={sliderValue}
                onChange={event => onSliderChange(zoomValueToHalfSpan(Number(event.target.value), defaultHalfSpan))}
                aria-label={copy.controls.slider}
            />

            <button
                type="button"
                className={styles.controlButton}
                onClick={onZoomIn}
                disabled={!canZoomIn}
                aria-label={copy.controls.zoomIn}
                title={copy.controls.zoomIn}
            >
                <PlusIcon />
            </button>

            <button
                type="button"
                className={`${styles.controlButton} ${styles.resetButton}`}
                onClick={onReset}
                disabled={!canReset}
                aria-label={copy.controls.reset}
                title={copy.controls.reset}
            >
                <ResetIcon />
            </button>
        </div>
    );
}

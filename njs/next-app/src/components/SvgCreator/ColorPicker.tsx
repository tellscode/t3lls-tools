import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent } from 'react';
import styles from './color-picker.module.scss';

type ColorPickerProps = {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
};

type HsvColor = { hue: number; saturation: number; brightness: number };

function normalizeHex(value: string): string | null {
    const match = value.trim().match(/^#?([\da-f]{3}|[\da-f]{6})$/i);
    if (!match) return null;

    const digits = match[1].length === 3
        ? match[1].split('').map(digit => digit + digit).join('')
        : match[1];
    return `#${digits.toLowerCase()}`;
}

function hexToHsv(hex: string): HsvColor {
    const normalized = normalizeHex(hex) || '#000000';
    const red = parseInt(normalized.slice(1, 3), 16) / 255;
    const green = parseInt(normalized.slice(3, 5), 16) / 255;
    const blue = parseInt(normalized.slice(5, 7), 16) / 255;
    const maximum = Math.max(red, green, blue);
    const minimum = Math.min(red, green, blue);
    const difference = maximum - minimum;
    let hue = 0;

    if (difference) {
        if (maximum === red) hue = ((green - blue) / difference) % 6;
        else if (maximum === green) hue = (blue - red) / difference + 2;
        else hue = (red - green) / difference + 4;
        hue *= 60;
        if (hue < 0) hue += 360;
    }

    return {
        hue,
        saturation: maximum === 0 ? 0 : difference / maximum,
        brightness: maximum,
    };
}

function hsvToHex({ hue, saturation, brightness }: HsvColor): string {
    const chroma = brightness * saturation;
    const section = hue / 60;
    const secondary = chroma * (1 - Math.abs(section % 2 - 1));
    const offset = brightness - chroma;
    const rgb = section < 1 ? [chroma, secondary, 0]
        : section < 2 ? [secondary, chroma, 0]
            : section < 3 ? [0, chroma, secondary]
                : section < 4 ? [0, secondary, chroma]
                    : section < 5 ? [secondary, 0, chroma]
                        : [chroma, 0, secondary];

    return `#${rgb.map(channel => Math.round((channel + offset) * 255).toString(16).padStart(2, '0')).join('')}`;
}

export default function ColorPicker({ id, label, value, onChange, disabled = false }: ColorPickerProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [hexDraft, setHexDraft] = useState(value);
    const pickerRef = useRef<HTMLDivElement>(null);
    const normalizedValue = normalizeHex(value) || '#000000';
    const hsv = hexToHsv(normalizedValue);

    useEffect(() => setHexDraft(value), [value]);

    useEffect(() => {
        if (!isOpen) return;

        function closeOnOutsideClick(event: MouseEvent) {
            if (event.target instanceof Node && !pickerRef.current?.contains(event.target)) setIsOpen(false);
        }
        function closeOnEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') setIsOpen(false);
        }

        document.addEventListener('pointerdown', closeOnOutsideClick);
        document.addEventListener('keydown', closeOnEscape);
        return () => {
            document.removeEventListener('pointerdown', closeOnOutsideClick);
            document.removeEventListener('keydown', closeOnEscape);
        };
    }, [isOpen]);

    function updateColor(nextColor: string) {
        const normalized = normalizeHex(nextColor);
        if (!normalized) return;
        setHexDraft(normalized);
        onChange(normalized);
    }

    function updateSaturationAndBrightness(event: PointerEvent<HTMLDivElement>) {
        const bounds = event.currentTarget.getBoundingClientRect();
        const saturation = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
        const brightness = 1 - Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
        updateColor(hsvToHex({ hue: hsv.hue, saturation, brightness }));
    }

    function handleSaturationKeys(event: ReactKeyboardEvent<HTMLDivElement>) {
        const increment = event.shiftKey ? 0.1 : 0.02;
        let saturation = hsv.saturation;
        let brightness = hsv.brightness;
        if (event.key === 'ArrowLeft') saturation -= increment;
        else if (event.key === 'ArrowRight') saturation += increment;
        else if (event.key === 'ArrowDown') brightness -= increment;
        else if (event.key === 'ArrowUp') brightness += increment;
        else return;
        event.preventDefault();
        updateColor(hsvToHex({ hue: hsv.hue, saturation: Math.max(0, Math.min(1, saturation)), brightness: Math.max(0, Math.min(1, brightness)) }));
    }

    return (
        <div className={styles.picker} ref={pickerRef}>
            <button
                id={id}
                type="button"
                className={styles.colorButton}
                aria-label={`${label} color`}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                disabled={disabled}
                onClick={() => setIsOpen(open => !open)}
            >
                <span className={styles.colorPreview} style={{ backgroundColor: normalizedValue }} />
            </button>
            {isOpen && (
                <div className={styles.popover} role="dialog" aria-label={`${label} color picker`}>
                    <div
                        className={styles.saturationArea}
                        role="slider"
                        tabIndex={0}
                        aria-label={`${label} saturation and brightness`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(hsv.saturation * 100)}
                        aria-valuetext={`${Math.round(hsv.saturation * 100)}% saturation, ${Math.round(hsv.brightness * 100)}% brightness`}
                        style={{ backgroundColor: `hsl(${hsv.hue} 100% 50%)` }}
                        onPointerDown={event => {
                            event.currentTarget.setPointerCapture(event.pointerId);
                            updateSaturationAndBrightness(event);
                        }}
                        onPointerMove={event => { if (event.buttons & 1) updateSaturationAndBrightness(event); }}
                        onKeyDown={handleSaturationKeys}
                    >
                        <span
                            className={styles.colorHandle}
                            style={{ left: `${hsv.saturation * 100}%`, top: `${(1 - hsv.brightness) * 100}%` }}
                        />
                    </div>
                    <label className={styles.controlLabel} htmlFor={`${id}-hue`}>Hue</label>
                    <input
                        id={`${id}-hue`}
                        className={styles.hueSlider}
                        type="range"
                        min="0"
                        max="360"
                        value={hsv.hue}
                        aria-label={`${label} hue`}
                        onChange={event => updateColor(hsvToHex({ ...hsv, hue: Number(event.target.value) }))}
                    />
                    <label className={styles.controlLabel} htmlFor={`${id}-hex`}>Hex code</label>
                    <div className={styles.hexField}>
                        <span aria-hidden="true">#</span>
                        <input
                            id={`${id}-hex`}
                            aria-label={`${label} hex color`}
                            type="text"
                            autoComplete="off"
                            spellCheck={false}
                            maxLength={7}
                            placeholder="557eaa"
                            value={hexDraft.replace(/^#/, '')}
                            onChange={event => {
                                const nextValue = event.target.value.replace(/^#/, '');
                                setHexDraft(nextValue);
                                const normalized = normalizeHex(nextValue);
                                if (normalized) onChange(normalized);
                            }}
                            onBlur={() => setHexDraft(normalizeHex(hexDraft) || normalizedValue)}
                            onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

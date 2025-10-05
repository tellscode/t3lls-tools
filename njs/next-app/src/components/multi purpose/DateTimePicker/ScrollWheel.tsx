import { useEffect, useRef, useState, type WheelEvent } from 'react';
import styles from './DateTimePicker.module.scss';

export type DateWheelProps = {
    value: number;
    syncKey?: number;
    resetKey?: number;
    animateOnChange?: boolean;
    onChange: (value: number) => void;
};

type ScrollWheelProps = DateWheelProps & {
    label: string;
    values: number[];
    formatValue?: (value: number) => string;
    cyclic?: boolean;
};

const renderedCycleCount = 5;
const settleDelay = 140;
const scrollTolerance = 4;

const positiveModulo = (value: number, divisor: number) => (value % divisor + divisor) % divisor;

export default function ScrollWheel({
    label,
    values,
    value,
    formatValue = value => String(value).padStart(2, '0'),
    cyclic = false,
    syncKey,
    resetKey,
    animateOnChange = false,
    onChange,
}: ScrollWheelProps) {
    const wheelRef = useRef<HTMLDivElement>(null);
    const settleTimerRef = useRef<number | null>(null);
    const programmaticFallbackTimerRef = useRef<number | null>(null);
    const animateNextScrollRef = useRef(false);
    const programmaticScrollRef = useRef(false);
    const programmaticTargetRef = useRef<number | null>(null);
    const lastWheelEventAtRef = useRef(0);
    const cycleLength = values.length;
    const renderedValues = cyclic ? Array.from({ length: renderedCycleCount }, () => values).flat() : values;
    const initialValueIndex = Math.max(0, values.indexOf(value));
    const initialIndex = cyclic ? cycleLength * 2 + initialValueIndex : initialValueIndex;
    const [selectedIndex, setSelectedIndex] = useState(initialIndex);
    const selectedIndexRef = useRef(initialIndex);
    const currentValueRef = useRef(value);

    currentValueRef.current = value;

    const setSelectedWheelIndex = (index: number) => {
        selectedIndexRef.current = index;
        setSelectedIndex(index);
    };

    const clearProgrammaticFallback = () => {
        if (programmaticFallbackTimerRef.current !== null) {
            window.clearTimeout(programmaticFallbackTimerRef.current);
            programmaticFallbackTimerRef.current = null;
        }
    };

    const finishProgrammaticScroll = () => {
        clearProgrammaticFallback();
        programmaticScrollRef.current = false;
        programmaticTargetRef.current = null;
    };

    const cancelProgrammaticScroll = () => {
        const wheel = wheelRef.current;
        if (programmaticScrollRef.current && wheel) {
            wheel.scrollTo({ top: wheel.scrollTop, behavior: 'auto' });
        }
        finishProgrammaticScroll();
    };

    const scrollToIndex = (index: number, behavior: ScrollBehavior) => {
        const wheel = wheelRef.current;
        const selected = wheel?.querySelector<HTMLButtonElement>(`[data-index="${index}"]`);
        if (!wheel || !selected) return;

        const target = selected.offsetTop - (wheel.clientHeight - selected.offsetHeight) / 2;
        const distance = target - wheel.scrollTop;
        programmaticScrollRef.current = true;
        programmaticTargetRef.current = target;

        if (Math.abs(distance) < scrollTolerance) {
            finishProgrammaticScroll();
            return;
        }

        wheel.scrollTo({ top: target, behavior });
        clearProgrammaticFallback();
        programmaticFallbackTimerRef.current = window.setTimeout(() => {
            if (wheelRef.current && programmaticTargetRef.current !== null) {
                wheelRef.current.scrollTo({ top: programmaticTargetRef.current, behavior: 'auto' });
            }
            finishProgrammaticScroll();
        }, behavior === 'smooth' ? 900 : 100);
    };

    const clearSettleTimer = () => {
        if (settleTimerRef.current !== null) {
            window.clearTimeout(settleTimerRef.current);
            settleTimerRef.current = null;
        }
    };

    const settleWheel = () => {
        const currentIndex = selectedIndexRef.current;
        const valueIndex = cyclic ? positiveModulo(currentIndex, cycleLength) : currentIndex;
        const targetIndex = cyclic ? cycleLength * 2 + valueIndex : valueIndex;

        if (targetIndex !== currentIndex) {
            setSelectedWheelIndex(targetIndex);
        }

        scrollToIndex(targetIndex, 'smooth');
        settleTimerRef.current = null;
    };

    const scheduleSettle = () => {
        clearSettleTimer();
        settleTimerRef.current = window.setTimeout(settleWheel, settleDelay);
    };

    useEffect(() => {
        const valueIndex = Math.max(0, values.indexOf(value));
        const currentIndex = selectedIndexRef.current;
        const nextIndex = cyclic
            ? valueIndex + Math.round((currentIndex - valueIndex) / cycleLength) * cycleLength
            : valueIndex;
        const boundedIndex = Math.max(0, Math.min(renderedValues.length - 1, nextIndex));

        if (boundedIndex !== currentIndex) {
            setSelectedWheelIndex(boundedIndex);
        }
    }, [value, values, cyclic, cycleLength, renderedValues.length]);

    useEffect(() => {
        scrollToIndex(selectedIndex, animateNextScrollRef.current || animateOnChange ? 'smooth' : 'auto');
        animateNextScrollRef.current = false;
    }, [selectedIndex, syncKey, resetKey, animateOnChange]);

    useEffect(() => () => {
        clearSettleTimer();
        clearProgrammaticFallback();
    }, []);

    const selectCenteredOption = () => {
        const wheel = wheelRef.current;
        if (!wheel) return;

        if (programmaticScrollRef.current) {
            const target = programmaticTargetRef.current;
            if (target === null || Math.abs(wheel.scrollTop - target) < scrollTolerance) {
                finishProgrammaticScroll();
            }
            return;
        }

        if (Date.now() - lastWheelEventAtRef.current < settleDelay) {
            scheduleSettle();
            return;
        }

        const center = wheel.scrollTop + wheel.clientHeight / 2;
        const options = Array.from(wheel.querySelectorAll('button')) as HTMLButtonElement[];
        const centered = options.reduce((closest, option) => {
            const distance = Math.abs(option.offsetTop + option.offsetHeight / 2 - center);
            const closestDistance = Math.abs(closest.offsetTop + closest.offsetHeight / 2 - center);
            return distance < closestDistance ? option : closest;
        }, options[0]);

        if (!centered) return;
        const centeredIndex = Number(centered.dataset.index);
        setSelectedWheelIndex(centeredIndex);
        const centeredValue = Number(centered.dataset.value);
        if (centeredValue !== currentValueRef.current) {
            onChange(centeredValue);
        }
        scheduleSettle();
    };

    const selectNextWheelValue = (event: WheelEvent<HTMLDivElement>) => {
        event.preventDefault();
        lastWheelEventAtRef.current = Date.now();
        cancelProgrammaticScroll();

        let nextIndex = selectedIndexRef.current + (event.deltaY > 0 ? 1 : -1);
        if (cyclic) {
            if (nextIndex < 0 || nextIndex >= renderedValues.length) {
                const currentValueIndex = positiveModulo(selectedIndexRef.current, cycleLength);
                const recenteredIndex = cycleLength * 2 + currentValueIndex;
                setSelectedWheelIndex(recenteredIndex);
                nextIndex = recenteredIndex + (event.deltaY > 0 ? 1 : -1);
            }
        } else if (nextIndex < 0 || nextIndex >= values.length) {
            scheduleSettle();
            return;
        }

        const nextValue = cyclic ? values[positiveModulo(nextIndex, cycleLength)] : values[nextIndex];
        animateNextScrollRef.current = true;
        setSelectedWheelIndex(nextIndex);
        onChange(nextValue);
        scheduleSettle();
    };

    return (
        <div className={styles.wheelGroup}>
            <span className={styles.wheelLabel}>{label}</span>
            <div className={styles.wheelViewport}>
                <div
                    ref={wheelRef}
                    className={styles.wheel}
                    role="listbox"
                    aria-label={label}
                    onScroll={selectCenteredOption}
                    onWheel={selectNextWheelValue}
                >
                    {renderedValues.map((option, index) => {
                        const distance = Math.abs(index - selectedIndex);
                        const optionClass = index === selectedIndex
                            ? styles.wheelOptionSelected
                            : distance === 1 ? styles.wheelOptionNear : distance === 2 ? styles.wheelOptionFar : styles.wheelOption;
                        return (
                            <button
                                key={`${option}-${index}`}
                                type="button"
                                className={optionClass}
                                data-value={option}
                                data-index={index}
                                aria-selected={index === selectedIndex}
                                onClick={() => {
                                    cancelProgrammaticScroll();
                                    animateNextScrollRef.current = true;
                                    setSelectedWheelIndex(index);
                                    onChange(option);
                                    scheduleSettle();
                                }}
                            >
                                {formatValue(option)}
                            </button>
                        );
                    })}
                </div>
                <div className={styles.wheelFade} />
            </div>
        </div>
    );
}
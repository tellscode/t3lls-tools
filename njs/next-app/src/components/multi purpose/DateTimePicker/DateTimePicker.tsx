import styles from './DateTimePicker.module.scss';
import ScrollWheel from './ScrollWheel';
import { useEffect, useRef, useState } from 'react';

type DateTimePickerProps = {
    value: Date;
    onChange: (value: Date) => void;
    animateOnChange?: boolean;
    resetKey?: number;
};

const weekdayNames = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const years = Array.from({ length: 151 }, (_, index) => 1950 + index);
const months = Array.from({ length: 12 }, (_, index) => index);
const hours = Array.from({ length: 24 }, (_, index) => index);
const minutes = Array.from({ length: 60 }, (_, index) => index);
const seconds = Array.from({ length: 60 }, (_, index) => index);
const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

export default function DateTimePicker({ value, onChange, animateOnChange = false, resetKey }: DateTimePickerProps) {
    const pickerRef = useRef<HTMLDivElement>(null);
    const [isCompact, setIsCompact] = useState(false);
    const year = value.getFullYear();
    const month = value.getMonth();
    const day = value.getDate();
    const calendarStart = new Date(year, month, 1);
    const leadingDays = (calendarStart.getDay() + 6) % 7;
    const calendarDays = Array.from({ length: 42 }, (_, index) => {
        const date = index - leadingDays + 1;
        return date > 0 && date <= daysInMonth(year, month) ? date : null;
    });

    const updateDate = (changes: Partial<{ year: number; month: number; day: number; hours: number; minutes: number; seconds: number }>) => {
        const nextYear = changes.year ?? year;
        const nextMonth = changes.month ?? month;
        const nextDay = Math.min(changes.day ?? day, daysInMonth(nextYear, nextMonth));
        const next = new Date(value);
        next.setFullYear(nextYear, nextMonth, nextDay);
        next.setHours(changes.hours ?? value.getHours(), changes.minutes ?? value.getMinutes(), changes.seconds ?? value.getSeconds(), 0);
        onChange(next);
    };

    useEffect(() => {
        const picker = pickerRef.current;
        if (!picker) return;

        const updateLayout = () => setIsCompact(picker.clientWidth < 760);
        updateLayout();

        const observer = new ResizeObserver(updateLayout);
        observer.observe(picker);
        return () => observer.disconnect();
    }, []);

    const wheelProps = { syncKey: value.getTime(), resetKey, animateOnChange, orientation: isCompact ? 'horizontal' as const : 'vertical' as const };

    return (
        <div ref={pickerRef} className={`${styles.picker} ${isCompact ? styles.pickerCompact : ''}`}>
            <div className={styles.wheelsRow}>
                <ScrollWheel {...wheelProps} label="YEAR" values={years} value={year} formatValue={String} onChange={nextYear => updateDate({ year: nextYear })} />
                <ScrollWheel {...wheelProps} label="MONTH" values={months} value={month} formatValue={monthIndex => monthNames[monthIndex].slice(0, 3)} onChange={nextMonth => updateDate({ month: nextMonth })} />
            </div>
            <div className={styles.calendar}>
                <div className={styles.weekdays}>
                    {weekdayNames.map(weekday => <span key={weekday}>{weekday}</span>)}
                </div>
                <div className={styles.calendarGrid}>
                    {calendarDays.map((calendarDay, index) => calendarDay === null ? <span key={`empty-${index}`} /> : (
                        <button
                            key={calendarDay}
                            type="button"
                            className={calendarDay === day ? styles.daySelected : styles.day}
                            aria-label={`${monthNames[month]} ${calendarDay}, ${year}`}
                            aria-pressed={calendarDay === day}
                            onClick={() => updateDate({ day: calendarDay })}
                        >
                            {calendarDay}
                        </button>
                    ))}
                </div>
            </div>
            <div className={styles.wheelsRow}>
                <ScrollWheel {...wheelProps} label="HOUR" values={hours} value={value.getHours()} cyclic onChange={nextHours => updateDate({ hours: nextHours })} />
                <ScrollWheel {...wheelProps} label="MIN" values={minutes} value={value.getMinutes()} cyclic onChange={nextMinutes => updateDate({ minutes: nextMinutes })} />
                <ScrollWheel {...wheelProps} label="SEC" values={seconds} value={value.getSeconds()} cyclic onChange={nextSeconds => updateDate({ seconds: nextSeconds })} />
            </div>
        </div>
    );
}

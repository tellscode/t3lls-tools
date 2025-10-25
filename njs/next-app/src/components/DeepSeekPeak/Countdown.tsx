import { Fragment } from 'react';
import { splitDuration } from '../../lib/deepseek-peak/format';
import type { Copy } from '../../lib/deepseek-peak/types';
import styles from './deepseek-peak.module.scss';

type CountdownProps = {
    remaining: number;
    label: string;
    copy: Copy;
};

function pad(value: number) {
    return String(value).padStart(2, '0');
}

export default function Countdown({ remaining, label, copy }: CountdownProps) {
    const parts = splitDuration(remaining);
    const units = copy.countdown.unitsShort;
    const groups = [
        ...(parts.days > 0 ? [{ value: parts.days, unit: units.days, key: 'days' }] : []),
        { value: parts.hours, unit: units.hours, key: 'hours' },
        { value: parts.minutes, unit: units.minutes, key: 'minutes' },
        { value: parts.seconds, unit: units.seconds, key: 'seconds' },
    ];

    return (
        <>
            <div
                className={`${styles.countdownDigits} ${parts.days > 0 ? styles.countdownDigitsLong : ''}`}
                aria-hidden="true"
            >
                {groups.map((group, index) => (
                    <Fragment key={group.key}>
                        {index > 0 && <span className={styles.countColon}>:</span>}
                        <span className={styles.countGroup}>
                            <span className={styles.countNumber}>{pad(group.value)}</span>
                            <span className={styles.countUnit}>{group.unit}</span>
                        </span>
                    </Fragment>
                ))}
            </div>
            <span className={styles.srOnly}>{copy.countdown.speech(label, parts)}</span>
        </>
    );
}

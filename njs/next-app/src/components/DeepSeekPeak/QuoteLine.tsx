import { useEffect, useState } from 'react';
import type { Copy, Locale, Rate } from '../../lib/deepseek-peak/types';
import CycleButton from './CycleButton';
import styles from './deepseek-peak.module.scss';

type QuoteLineProps = {
    locale: Locale;
    copy: Copy;
    rate: Rate;
    phaseKey: string;
};

function hash(value: string) {
    let result = 0;
    for (let index = 0; index < value.length; index += 1) {
        result = (result * 31 + value.charCodeAt(index)) >>> 0;
    }
    return result;
}

export default function QuoteLine({ locale, copy, rate, phaseKey }: QuoteLineProps) {
    const pool = copy.quotes[rate];
    const startIndex = hash(phaseKey) % pool.length;
    const [cycle, setCycle] = useState(0);

    useEffect(() => {
        setCycle(0);
    }, [locale, rate, phaseKey]);

    const index = (startIndex + cycle) % pool.length;
    const quote = pool[index];

    return (
        <blockquote className={`${styles.noteCard} ${styles.quoteWrap}`}>
            <span className={styles.quoteMark} aria-hidden="true">“</span>
            <div className={styles.quoteBody}>
                <div className={styles.noteHead}>
                    <span className={styles.quoteEyebrow}>{copy.quotes.eyebrow}</span>
                    <CycleButton
                        label={copy.quotes.cycle}
                        onClick={() => setCycle(value => value + 1)}
                    />
                </div>
                <p
                    className={styles.quoteText}
                    key={`${locale}-${phaseKey}-${rate}-${index}`}
                >
                    {quote}
                </p>
            </div>
        </blockquote>
    );
}

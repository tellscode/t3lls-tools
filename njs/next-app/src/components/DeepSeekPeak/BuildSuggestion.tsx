import { useEffect, useState } from 'react';
import { getBuildBucket } from '../../lib/deepseek-peak/build';
import type { Copy, Locale } from '../../lib/deepseek-peak/types';
import CycleButton from './CycleButton';
import styles from './deepseek-peak.module.scss';

type BuildSuggestionProps = {
    locale: Locale;
    copy: Copy;
    remaining: number | null;
    phaseKey: string;
};

function hash(value: string) {
    let result = 0;
    for (let index = 0; index < value.length; index += 1) {
        result = (result * 31 + value.charCodeAt(index)) >>> 0;
    }
    return result;
}

function BuildIcon() {
    return (
        <svg viewBox="0 0 20 20" aria-hidden="true">
            <path
                d="M12.9 3.6a4 4 0 0 0-4.6 5.3L3.6 13.6a1.7 1.7 0 0 0 2.4 2.4l4.7-4.7a4 4 0 0 0 5.3-4.6l-2.4 2.4-1.8-.5-.5-1.8 2.4-2.4a4 4 0 0 0-.8-.8Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export default function BuildSuggestion({
    locale,
    copy,
    remaining,
    phaseKey,
}: BuildSuggestionProps) {
    const bucket = getBuildBucket(remaining);
    const pool = copy.build.suggestions[bucket];
    const startIndex = hash(`${locale}-${bucket}-${phaseKey}`) % pool.length;
    const [cycle, setCycle] = useState(0);

    useEffect(() => {
        setCycle(0);
    }, [locale, bucket, phaseKey]);

    const index = (startIndex + cycle) % pool.length;
    const suggestion = pool[index];

    return (
        <aside
            className={`${styles.noteCard} ${styles.buildCard}`}
            aria-label={copy.build.eyebrow}
        >
            <span className={styles.buildMark} aria-hidden="true">
                <BuildIcon />
            </span>
            <div className={styles.buildBody}>
                <div className={styles.noteHead}>
                    <span className={styles.buildEyebrow}>{copy.build.eyebrow}</span>
                    <CycleButton
                        label={copy.build.cycle}
                        onClick={() => setCycle(value => value + 1)}
                    />
                </div>
                <p
                    className={styles.buildText}
                    key={`${locale}-${bucket}-${phaseKey}-${index}`}
                >
                    {suggestion}
                </p>
            </div>
        </aside>
    );
}

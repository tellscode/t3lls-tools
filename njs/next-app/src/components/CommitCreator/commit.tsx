import styles from './commit.module.scss';
import { useEffect, useState } from 'react';
import DateTimePicker from '../multi purpose/DateTimePicker/DateTimePicker';
import { CheckboxControl, RadioControl } from '../multi purpose/controls';
import Icon from '../multi purpose/icons';

type RandomPart = 'seconds' | 'minutes' | 'hours' | 'day' | 'month' | 'year';

const randomParts: { key: RandomPart; label: string }[] = [
    { key: 'year', label: 'year' },
    { key: 'month', label: 'month' },
    { key: 'day', label: 'day' },
    { key: 'hours', label: 'hour' },
    { key: 'minutes', label: 'min' },
    { key: 'seconds', label: 'sec' },
];

const randomDifferentValue = (current: number, minimum: number, maximum: number): number => {
    const range = maximum - minimum + 1;
    if (range <= 1) return minimum;

    const currentIndex = current >= minimum && current <= maximum ? current - minimum : -1;
    let nextIndex = Math.floor(Math.random() * (range - 1));
    if (currentIndex >= 0 && nextIndex >= currentIndex) nextIndex += 1;
    return minimum + nextIndex;
};

// Format the browser-local date and offset used by the generated git command.
const formatDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    const offset = -date.getTimezoneOffset();
    const sign = offset >= 0 ? '+' : '-';
    const offsetHours = String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0');
    const offsetMinutes = String(Math.abs(offset) % 60).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${sign}${offsetHours}${offsetMinutes}`;
};

export default function CommitCreator() {
    const [dateTime, setDateTime] = useState<Date | null>(null);
    const [message, setMessage] = useState("");
    const [command, setCommand] = useState("");
    const [allowTrue, setAllowTrue] = useState(false);
    const [prevMessage, setPrevMessage] = useState("");
    const [osType, setOsType] = useState<'linux' | 'windows'>('linux');
    const [addAll, setAddAll] = useState(false);
    const [prevAddAll, setPrevAddAll] = useState(false);
    const [push, setPush] = useState(false);
    const [animatePicker, setAnimatePicker] = useState(false);
    const [pickerVersion, setPickerVersion] = useState(0);
    const [copied, setCopied] = useState(false);
    const [now, setNow] = useState(() => Date.now());
    const [randomizeByClick, setRandomizeByClick] = useState(false);
    const [selectedParts, setSelectedParts] = useState<Record<RandomPart, boolean>>({ year: false, month: false, day: false, hours: true, minutes: true, seconds: true });

    useEffect(() => {
        const currentDate = new Date();
        setDateTime(currentDate);
        setNow(currentDate.getTime());
    }, []);

    useEffect(() => {
        const clock = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(clock);
    }, []);

    useEffect(() => {
        let messageString = "";
        let dateString = dateTime ? formatDate(dateTime) : '';
        let msg = allowTrue ? "init: empty commit" : message;
        if (msg.trim()) {
            const lines = msg.split("\n").filter(line => line.trim() !== "");
            messageString = lines.map(line => `-m "${line.trim()}"`).join(" ") + " ";
        }
        let allow = allowTrue ? '--allow-empty ' : '';
        let addAfter = addAll ? 'git add . && ' : '';
        let pushAfter = push ? ' && git push' : '';
        let prefix = osType === 'windows'
            ? `set GIT_COMMITTER_DATE=\"${dateString}\" && `
            : `GIT_COMMITTER_DATE=\"${dateString}\" `;
        setCommand(`${prefix}${addAfter}git commit ${messageString}${allow}--date=\"${dateString}\"${pushAfter}`.trim());
    }, [dateTime, message, allowTrue, addAll, push, osType]);

    const applyRandomizedDate = (parts: RandomPart[]) => {
        const newDate = new Date(dateTime || new Date());
        parts.forEach(part => {
            if (part === 'seconds') newDate.setSeconds(randomDifferentValue(newDate.getSeconds(), 0, 59));
            if (part === 'minutes') newDate.setMinutes(randomDifferentValue(newDate.getMinutes(), 0, 59));
            if (part === 'hours') newDate.setHours(randomDifferentValue(newDate.getHours(), 0, 23));
            if (part === 'day') {
                const daysInMonth = new Date(newDate.getFullYear(), newDate.getMonth() + 1, 0).getDate();
                newDate.setDate(randomDifferentValue(newDate.getDate(), 1, daysInMonth));
            }
            if (part === 'month') {
                const currentDay = newDate.getDate();
                const nextMonth = randomDifferentValue(newDate.getMonth(), 0, 11);
                newDate.setDate(1);
                newDate.setMonth(nextMonth);
                newDate.setDate(Math.min(currentDay, new Date(newDate.getFullYear(), nextMonth + 1, 0).getDate()));
            }
            if (part === 'year') {
                const currentYear = new Date().getFullYear();
                newDate.setFullYear(randomDifferentValue(newDate.getFullYear(), currentYear - 5, currentYear + 4));
            }
        });
        newDate.setMilliseconds(0);
        setAnimatePicker(true);
        setDateTime(newDate);
        window.setTimeout(() => setAnimatePicker(false), 700);
    };

    const randomizePart = (part: RandomPart) => applyRandomizedDate([part]);

    const toggleInitialCommit = (checked: boolean) => {
        if (checked) {
            setPrevMessage(message);
            setPrevAddAll(addAll);
            setAllowTrue(true);
            setAddAll(false);
            setMessage('init: empty commit');
        } else {
            setAllowTrue(false);
            setAddAll(prevAddAll);
            setMessage(prevMessage);
        }
    };

    const copyCommand = async () => {
        await navigator.clipboard.writeText(command);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
    };

    const resetDate = () => {
        const now = new Date();
        now.setMilliseconds(0);
        setAnimatePicker(true);
        setPickerVersion(version => version + 1);
        setDateTime(now);
        window.setTimeout(() => setAnimatePicker(false), 700);
    };

    const commitIsRecent = dateTime === null || (dateTime.getTime() <= now && now - dateTime.getTime() <= 10 * 60 * 1000);
    const selectedRandomParts = randomParts.filter(part => selectedParts[part.key]).map(part => part.key);

    return (
        <main className={styles.body}>
            <div className={styles.workspace}>
                <section className={`${styles.panel} ${styles.messagePanel}`}>
                    <div className={styles.panelHeader}>
                        <div><span className={styles.eyebrow}>01 / INPUT</span><h2>Commit message</h2></div>
                        <span className={styles.panelTag}>required</span>
                    </div>
                    <textarea
                        className={styles.messageInput}
                        placeholder="Describe the change..."
                        value={allowTrue ? 'init: empty commit' : message}
                        onChange={event => setMessage(event.target.value)}
                        disabled={allowTrue}
                    />
                    <div className={styles.inputMeta}><span>{message.length} characters</span><span>plain text / multiline</span></div>
                </section>

                <section className={`${styles.panel} ${styles.datePanel}`}>
                    <div className={styles.panelHeader}>
                        <div><span className={styles.eyebrow}>02 / TIMESTAMP</span><h2>Date & time</h2></div>
                        <div className={styles.timeStatus} aria-live="polite">
                            <span className={`${styles.statusOption} ${commitIsRecent ? styles.statusOptionLocalActive : ''}`}><span /> local time</span>
                            <span className={`${styles.statusOption} ${!commitIsRecent ? styles.statusOptionSpoofedActive : ''}`}><span /> spoofed</span>
                        </div>
                    </div>
                    <div className={styles.dateContainer}>
                        {dateTime && <DateTimePicker value={dateTime} onChange={setDateTime} animateOnChange={animatePicker} resetKey={pickerVersion} />}
                    </div>
                    <div className={styles.randomPanel}>
                        <div className={styles.randomHeader}><div><span className={styles.eyebrow}>RANDOMIZATION</span><strong>{randomizeByClick ? 'Click a timestamp part to randomize it' : 'Choose timestamp parts to randomize'}</strong></div></div>
                        <div className={styles.timestampToolbar}>
                            <button type="button" className={`${styles.randomModeToggle} ${randomizeByClick ? styles.randomModeActive : ''}`} aria-pressed={randomizeByClick} onClick={() => setRandomizeByClick(previous => !previous)}>
                                <span className={styles.randomModeMark} aria-hidden="true" /> click to randomize parts
                            </button>
                            {dateTime && <div className={styles.timestampParts} aria-label="Timestamp randomizer">
                                {randomParts.map((part, index) => <span key={part.key} className={styles.timestampPartGroup}>
                                    <button type="button" className={`${styles.timestampPart} ${!randomizeByClick && selectedParts[part.key] ? styles.timestampPartSelected : ''} ${randomizeByClick ? styles.timestampPartDirect : ''}`} onClick={() => randomizeByClick ? randomizePart(part.key) : setSelectedParts(previous => ({ ...previous, [part.key]: !previous[part.key] }))} title={randomizeByClick ? `Randomize ${part.label}` : `Toggle ${part.label}`} aria-label={randomizeByClick ? `Randomize ${part.label}` : `Toggle ${part.label} randomization`}>{part.key === 'year' ? dateTime.getFullYear() : part.key === 'month' ? String(dateTime.getMonth() + 1).padStart(2, '0') : part.key === 'day' ? String(dateTime.getDate()).padStart(2, '0') : part.key === 'hours' ? String(dateTime.getHours()).padStart(2, '0') : part.key === 'minutes' ? String(dateTime.getMinutes()).padStart(2, '0') : String(dateTime.getSeconds()).padStart(2, '0')}</button>
                                    {index === 2 && <span className={styles.timestampDivider}>T</span>}
                                    {index < 2 && <span className={styles.timestampDivider}>-</span>}
                                    {index === 3 && <span className={styles.timestampDivider}>:</span>}
                                    {index === 4 && <span className={styles.timestampDivider}>:</span>}
                                </span>)}
                            </div>}
                            <div className={styles.timestampActions}>
                                <button type="button" className={styles.actionButton} disabled={randomizeByClick || selectedRandomParts.length === 0} onClick={() => applyRandomizedDate(selectedRandomParts)}><Icon name="shuffle" size={16} /> randomize selected</button>
                                <button type="button" className={styles.ghostButton} onClick={resetDate}><Icon name="rotate" size={15} /> reset to current date &amp; time</button>
                            </div>
                        </div>
                    </div>
                </section>

                <section className={`${styles.panel} ${styles.commandPanel}`}>
                    <div className={styles.panelHeader}>
                        <div><span className={styles.eyebrow}>03 / OUTPUT</span><h2>Generated command</h2></div>
                        <button type="button" className={styles.copyButton} onClick={copyCommand}><Icon name="copy" size={15} /> {copied ? 'copied' : 'copy command'}</button>
                    </div>
                    <div className={styles.commandBox}>
                        <span className={styles.prompt}>$</span>
                        <textarea className={styles.commandTextarea} value={command} readOnly aria-label="Generated git command" />
                    </div>
                    <div className={styles.commandToolbar}>
                        <CheckboxControl id="add-all" label="git add ." checked={addAll} disabled={allowTrue} onChange={setAddAll} />
                        <CheckboxControl id="push-after-commit" label="git push" checked={push} onChange={setPush} />
                        <CheckboxControl id="initial-commit" label="initial commit" checked={allowTrue} onChange={toggleInitialCommit} />
                        <div className={styles.shellGroup}>
                            <span className={styles.eyebrow}>TARGET SHELL</span>
                            <div className={styles.shellOptions}>
                                <RadioControl id="linux" name="osType" label="Linux / Mac" checked={osType === 'linux'} onChange={() => setOsType('linux')} />
                                <RadioControl id="windows" name="osType" label="Windows" checked={osType === 'windows'} onChange={() => setOsType('windows')} />
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
    DEFAULT_VAT_PRESET_ID,
    MIN_TOPUP,
    SWEET_SPOT_TOPUP,
    VAT_PRESETS,
    calculateTopup,
    ceilToCents,
    clampVatRate,
    detectVatPresetFromLanguages,
    formatCurrency,
    formatPercent,
    formatVatPercent,
} from '../../lib/openrouter-topup/calculator';
import TopupChart from './TopupChart';
import VatFlag from './VatFlag';
import styles from './openrouter-topup.module.scss';

const QUICK_TOPUPS = [
    { label: '$5 minimum', value: MIN_TOPUP },
    { label: '$10', value: 10 },
    { label: `${formatCurrency(SWEET_SPOT_TOPUP)} sweet spot`, value: SWEET_SPOT_TOPUP },
    { label: '$20', value: 20 },
    { label: '$50', value: 50 },
];

const SLIDER_POSITIONS = 10000;
const SLIDER_BASE_MAX = 1000;

function vatRateToInput(rate: number): string {
    return String(Number((rate * 100).toFixed(2)));
}

function toCents(value: number): number {
    return Math.round(value * 100) / 100;
}

/**
 * The slider uses a logarithmic mapping so low top-ups stay precise while the
 * upper range can grow smoothly toward higher amounts.
 */
function amountToSliderPosition(amount: number, maxAmount: number): number {
    const safeMax = Math.max(SLIDER_BASE_MAX, maxAmount);
    const clamped = Math.min(safeMax, Math.max(MIN_TOPUP, amount));
    const progress = Math.log(clamped / MIN_TOPUP) / Math.log(safeMax / MIN_TOPUP);
    return Math.round(Math.min(1, Math.max(0, progress)) * SLIDER_POSITIONS);
}

function sliderPositionToAmount(position: number, maxAmount: number): number {
    const safeMax = Math.max(SLIDER_BASE_MAX, maxAmount);
    const progress = Math.min(1, Math.max(0, position / SLIDER_POSITIONS));
    return toCents(MIN_TOPUP * (safeMax / MIN_TOPUP) ** progress);
}

const DEFAULT_VAT_PRESET =
    VAT_PRESETS.find(preset => preset.id === DEFAULT_VAT_PRESET_ID) ?? VAT_PRESETS[0];

export default function OpenRouterTopup() {
    const [topupInput, setTopupInput] = useState(SWEET_SPOT_TOPUP.toFixed(2));
    const [vatInput, setVatInput] = useState(vatRateToInput(DEFAULT_VAT_PRESET.rate));
    const [vatPreset, setVatPreset] = useState(DEFAULT_VAT_PRESET.id);
    const vatInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const languages = navigator.languages?.length
            ? navigator.languages
            : navigator.language
              ? [navigator.language]
              : [];
        const preset = detectVatPresetFromLanguages(languages);
        setVatPreset(preset.id);
        setVatInput(vatRateToInput(preset.rate));
    }, []);

    const parsedTopup = Number.parseFloat(topupInput);
    const parsedVat = Number.parseFloat(vatInput);

    const topupIsValid = Number.isFinite(parsedTopup) && parsedTopup >= MIN_TOPUP;
    const topupAmount = toCents(Math.max(MIN_TOPUP, Number.isFinite(parsedTopup) ? parsedTopup : MIN_TOPUP));
    const vatRate = clampVatRate(Number.isFinite(parsedVat) ? parsedVat : 0);
    const vatLabel = formatVatPercent(vatRate);

    const calculation = useMemo(() => calculateTopup(topupAmount, vatRate), [topupAmount, vatRate]);
    const sweetSpot = useMemo(() => calculateTopup(SWEET_SPOT_TOPUP, vatRate), [vatRate]);
    const minimumTopup = useMemo(() => calculateTopup(MIN_TOPUP, vatRate), [vatRate]);

    const flagId = useMemo(() => {
        if (vatPreset !== 'custom') return vatPreset;
        const matchingPreset = VAT_PRESETS.find(
            preset => Math.abs(preset.rate - vatRate) < 0.0005,
        );
        return matchingPreset?.id ?? 'custom';
    }, [vatPreset, vatRate]);

    const chartMaxTopup = useMemo(
        () => ceilToCents(Math.max(32, Math.max(topupAmount, SWEET_SPOT_TOPUP) * 1.15)),
        [topupAmount],
    );
    const sliderTopupMax = Math.max(
        SLIDER_BASE_MAX,
        Math.ceil(topupAmount / SLIDER_BASE_MAX) * SLIDER_BASE_MAX,
    );

    const topupWarning = topupIsValid
        ? null
        : !topupInput.trim() || !Number.isFinite(parsedTopup)
          ? `Enter a top-up of at least ${formatCurrency(MIN_TOPUP)}.`
          : `Minimum top-up is ${formatCurrency(MIN_TOPUP)} — using ${formatCurrency(MIN_TOPUP)} in the calculation.`;

    const statusText =
        Math.abs(calculation.topup - SWEET_SPOT_TOPUP) < 0.005
            ? 'Sweet spot: largest top-up still on the $0.80 minimum fee. $14.55 costs $0.03 more for only $0.01 more credit.'
            : calculation.belowSweetSpot
              ? `Add ${formatCurrency(calculation.shortfallToSweetSpot)} more to reach the ${formatCurrency(SWEET_SPOT_TOPUP)} sweet spot.`
              : 'Past the sweet spot — the 5.5% fee applies, rounded up to the next cent.';

    const handleTopupBlur = () => {
        setTopupInput(
            toCents(
                Math.max(MIN_TOPUP, Number.isFinite(parsedTopup) ? parsedTopup : MIN_TOPUP),
            ).toFixed(2),
        );
    };

    const handleVatBlur = () => {
        const normalized = Number.isFinite(parsedVat) ? Math.min(100, Math.max(0, parsedVat)) : 0;
        setVatInput(String(Number(normalized.toFixed(2))));
    };

    const handlePresetChange = (event: ChangeEvent<HTMLSelectElement>) => {
        const nextPreset = event.target.value;
        setVatPreset(nextPreset);
        if (nextPreset === 'custom') {
            vatInputRef.current?.focus();
            vatInputRef.current?.select();
            return;
        }
        const preset = VAT_PRESETS.find(item => item.id === nextPreset);
        if (preset) setVatInput(vatRateToInput(preset.rate));
    };

    const handleCustomVatChange = (event: ChangeEvent<HTMLInputElement>) => {
        setVatInput(event.target.value);
        setVatPreset('custom');
    };

    const handleTopupInputChange = (event: ChangeEvent<HTMLInputElement>) => {
        setTopupInput(event.target.value);
    };

    return (
        <div className={styles.page}>
            <div className={styles.ambientGlow} aria-hidden="true" />

            <header className={styles.topBar}>
                <Link href="/" className={styles.brand} aria-label="t3lls tools home">
                    <span className={styles.brandMark}>
                        <img src="/t3.svg" alt="" />
                    </span>
                    <span className={styles.brandCopy}>
                        <span>t3lls tools</span>
                        <strong>Top-Up Sweetspot</strong>
                    </span>
                </Link>

                <Link href="/" className={styles.backLink}>
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path
                            d="M9.5 3.5 5 8l4.5 4.5M5.5 8H13"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                    <span>All tools</span>
                </Link>
            </header>

            <main className={styles.main}>
                <section className={styles.hero}>
                    <div className={styles.heroCopy}>
                        <span className={styles.eyebrow}>
                            <span className={styles.liveDot} />
                            Card top-up calculator
                        </span>
                        <h1>
                            Find the card top-up <span className={styles.heroHighlight}>sweet spot.</span>
                        </h1>
                        <p>
                            OpenRouter card top-ups charge 5.5% with a $0.80 minimum, rounded up to
                            the next cent, plus VAT on the top-up and fee. The $0.80 minimum is the
                            better deal up through $14.54; at $14.55 the fee jumps to $0.81, so you
                            pay 3¢ more for only 1¢ more credit.
                        </p>
                    </div>

                    <aside className={styles.disclaimer} role="note">
                        <span className={styles.disclaimerMark} aria-hidden="true">
                            !
                        </span>
                        <div>
                            <strong>Independent &amp; unofficial</strong>
                            <p>
                                This page is <b>not associated with OpenRouter</b>. It is not
                                affiliated with, endorsed by, or sponsored by OpenRouter. Fee and VAT
                                treatment are assumptions for comparison only — check your actual
                                checkout total.
                            </p>
                        </div>
                    </aside>
                </section>

                <section className={styles.answerPanel} aria-label="Sweet spot summary">
                    <div className={styles.answerLead}>
                        <span className={styles.answerEyebrow}>
                            <span>The sweet spot</span>
                            {flagId !== 'none' && flagId !== 'custom' && (
                                <span key={flagId} className={styles.eyebrowFlag} aria-hidden="true">
                                    <VatFlag id={flagId} />
                                </span>
                            )}
                        </span>
                        <div className={styles.answerAmount}>{formatCurrency(SWEET_SPOT_TOPUP)}</div>
                        <p>
                            Smallest cent-rounded top-up where the 5.5% card fee matches the $0.80
                            minimum.
                        </p>
                    </div>

                    <div className={styles.answerMetrics}>
                        <div className={styles.answerMetric}>
                            <span>Credits received</span>
                            <strong>{formatCurrency(SWEET_SPOT_TOPUP)}</strong>
                            <small>added to OpenRouter</small>
                        </div>
                        <div className={styles.answerMetric}>
                            <span>Card fee</span>
                            <strong>{formatCurrency(sweetSpot.fee)}</strong>
                            <small>the $0.80 minimum fee</small>
                        </div>
                        <div className={styles.answerMetric}>
                            <span>VAT · {vatLabel}</span>
                            <strong>{formatCurrency(sweetSpot.vat)}</strong>
                            <small>on top-up + fee</small>
                        </div>
                        <div className={`${styles.answerMetric} ${styles.answerMetricAccent}`}>
                            <span>Total card charge</span>
                            <strong>{formatCurrency(sweetSpot.totalSpend)}</strong>
                            <small>{formatPercent(sweetSpot.effectiveOverhead)} overhead</small>
                        </div>
                    </div>
                </section>

                <div className={styles.workspace}>
                    <section className={`${styles.panel} ${styles.controlsPanel}`} aria-labelledby="controls-title">
                        <div className={styles.panelHead}>
                            <span className={styles.panelEyebrow}>01 / Calculator</span>
                            <h2 id="controls-title">Your top-up</h2>
                        </div>

                        <div className={styles.controlGroup}>
                            <div className={styles.labelRow}>
                                <label htmlFor="topup-amount">Top-up amount</label>
                                <span className={styles.labelMeta}>min {formatCurrency(MIN_TOPUP)}</span>
                            </div>
                            <div className={styles.amountField}>
                                <span aria-hidden="true">$</span>
                                <input
                                    id="topup-amount"
                                    type="number"
                                    min={MIN_TOPUP}
                                    step="0.01"
                                    inputMode="decimal"
                                    value={topupInput}
                                    onChange={handleTopupInputChange}
                                    onBlur={handleTopupBlur}
                                />
                                <span>USD</span>
                            </div>

                            <input
                                className={styles.amountSlider}
                                type="range"
                                min={0}
                                max={SLIDER_POSITIONS}
                                step={1}
                                value={amountToSliderPosition(topupAmount, sliderTopupMax)}
                                onChange={event =>
                                    setTopupInput(
                                        sliderPositionToAmount(
                                            Number.parseFloat(event.target.value),
                                            sliderTopupMax,
                                        ).toFixed(2),
                                    )
                                }
                                aria-label="Top-up amount slider"
                                aria-valuetext={`${formatCurrency(topupAmount)} top-up`}
                            />
                            <div className={styles.sliderScale} aria-hidden="true">
                                <span>{formatCurrency(MIN_TOPUP)}</span>
                                <span>drag for higher top-ups</span>
                                <span>
                                    ${sliderTopupMax.toLocaleString('en-US', {
                                        maximumFractionDigits: 0,
                                    })}
                                </span>
                            </div>

                            <div className={styles.chipRow}>
                                {QUICK_TOPUPS.map(option => {
                                    const active = Math.abs(calculation.topup - option.value) < 0.005;
                                    const isSweet = option.value === SWEET_SPOT_TOPUP;
                                    return (
                                        <button
                                            key={option.label}
                                            type="button"
                                            className={`${styles.chip} ${active ? styles.chipActive : ''} ${
                                                isSweet ? styles.chipSweet : ''
                                            }`}
                                            onClick={() => setTopupInput(toCents(option.value).toFixed(2))}
                                            aria-pressed={active}
                                        >
                                            {option.label}
                                        </button>
                                    );
                                })}
                            </div>

                            {topupWarning ? (
                                <p className={styles.warningText} role="status">
                                    {topupWarning}
                                </p>
                            ) : (
                                <p
                                    className={`${styles.statusText} ${
                                        calculation.belowSweetSpot
                                            ? styles.statusTextFloor
                                            : styles.statusTextOptimal
                                    }`}
                                    role="status"
                                >
                                    <span aria-hidden="true" />
                                    {statusText}
                                </p>
                            )}
                        </div>

                        <div className={styles.divider} />

                        <div className={styles.controlGroup}>
                            <div className={styles.labelRow}>
                                <label htmlFor="vat-preset">VAT preset</label>
                                <span className={styles.labelMeta}>on top-up + fee</span>
                            </div>
                            <div className={styles.vatRow}>
                                <select
                                    id="vat-preset"
                                    className={styles.vatSelect}
                                    value={vatPreset}
                                    onChange={handlePresetChange}
                                >
                                    {VAT_PRESETS.map(preset => (
                                        <option key={preset.id} value={preset.id}>
                                            {preset.label}
                                        </option>
                                    ))}
                                    <option value="custom">Custom rate</option>
                                </select>

                                <div className={styles.vatField}>
                                    <label htmlFor="vat-rate" className={styles.srOnly}>
                                        VAT rate in percent
                                    </label>
                                    <input
                                        ref={vatInputRef}
                                        id="vat-rate"
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="0.1"
                                        inputMode="decimal"
                                        value={vatInput}
                                        onChange={handleCustomVatChange}
                                        onBlur={handleVatBlur}
                                    />
                                    <span aria-hidden="true">%</span>
                                </div>
                            </div>
                        </div>

                        <div className={styles.divider} />

                        <dl className={styles.breakdown}>
                            <div>
                                <dt>
                                    Top-up credits
                                    <small>what lands in OpenRouter</small>
                                </dt>
                                <dd>{formatCurrency(calculation.credits)}</dd>
                            </div>
                            <div>
                                <dt>
                                    Card service fee
                                    <small>
                                        {calculation.feeIsMinimum
                                            ? `${formatPercent(calculation.effectiveFeeRate)} effective — $0.80 minimum applies`
                                            : '5.5% rate, rounded up to the next cent'}
                                    </small>
                                </dt>
                                <dd>
                                    <span
                                        className={`${styles.feeBadge} ${
                                            calculation.feeIsMinimum
                                                ? styles.feeBadgeFloor
                                                : styles.feeBadgeOptimal
                                        }`}
                                    >
                                        {calculation.feeIsMinimum ? 'min fee' : '5.5%'}
                                    </span>
                                    {formatCurrency(calculation.fee)}
                                </dd>
                            </div>
                            <div>
                                <dt>
                                    VAT · {vatLabel}
                                    <small>charged on top-up + fee</small>
                                </dt>
                                <dd>{formatCurrency(calculation.vat)}</dd>
                            </div>
                            <div className={styles.totalRow}>
                                <dt>Total card charge</dt>
                                <dd>{formatCurrency(calculation.totalSpend)}</dd>
                            </div>
                            <div className={styles.secondaryRow}>
                                <dt>Effective overhead</dt>
                                <dd>{formatPercent(calculation.effectiveOverhead)}</dd>
                            </div>
                            <div className={styles.secondaryRow}>
                                <dt>Credits per $1 spent</dt>
                                <dd>${calculation.creditsPerDollar.toFixed(3)}</dd>
                            </div>
                        </dl>
                    </section>

                    <section className={`${styles.panel} ${styles.chartPanel}`} aria-labelledby="chart-heading">
                        <div className={styles.chartHead}>
                            <div>
                                <span className={styles.panelEyebrow}>02 / Graph</span>
                                <h2 id="chart-heading">What you get vs. what you spend</h2>
                            </div>
                            <span className={styles.chartBadge}>VAT {vatLabel}</span>
                        </div>

                        <TopupChart
                            calculation={calculation}
                            vatRate={vatRate}
                            maxTopup={chartMaxTopup}
                        />

                        <div className={styles.compareRow}>
                            <div className={styles.compareCard}>
                                <span className={styles.compareLabel}>At the $5 minimum</span>
                                <strong>
                                    {formatCurrency(minimumTopup.totalSpend)} spent →{' '}
                                    {formatCurrency(minimumTopup.credits)} credits
                                </strong>
                                <small>{formatPercent(minimumTopup.effectiveOverhead)} overhead</small>
                            </div>
                            <div className={`${styles.compareCard} ${styles.compareCardBest}`}>
                                <span className={styles.compareLabel}>
                                    At the {formatCurrency(SWEET_SPOT_TOPUP)} sweet spot
                                </span>
                                <strong>
                                    {formatCurrency(sweetSpot.totalSpend)} spent →{' '}
                                    {formatCurrency(sweetSpot.credits)} credits
                                </strong>
                                <small>{formatPercent(sweetSpot.effectiveOverhead)} overhead</small>
                            </div>
                        </div>
                    </section>
                </div>

                <section className={styles.mathStrip} aria-label="Calculation method">
                    <div className={styles.mathItem}>
                        <span>01 / Card fee</span>
                        <code>max($0.80, ceil_cent(5.5% × top-up))</code>
                    </div>
                    <div className={styles.mathItem}>
                        <span>02 / VAT</span>
                        <code>round_cent(VAT% × (top-up + fee))</code>
                    </div>
                    <div className={styles.mathItem}>
                        <span>03 / Total spend</span>
                        <code>top-up + rounded fee + rounded VAT</code>
                    </div>
                    <div className={styles.mathItem}>
                        <span>04 / Credits received</span>
                        <code>top-up amount</code>
                    </div>
                </section>
            </main>

            <footer className={styles.footer}>
                <span>Built by t3lls · runs locally in your browser</span>
                <span>Not associated with OpenRouter.</span>
            </footer>
        </div>
    );
}

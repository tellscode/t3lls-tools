export const CARD_FEE_RATE = 0.055;
export const CARD_FEE_MIN = 0.8;
export const MIN_TOPUP = 5;

/**
 * Largest cent-rounded top-up that still pays the $0.80 minimum fee.
 * $14.54 × 5.5% = $0.7997 → $0.80 floor.
 * $14.55 × 5.5% = $0.80025 → rounded up to $0.81, which costs 3¢ more total
 * for only 1¢ more credit, so $14.55 is past the sweet spot.
 */
export const SWEET_SPOT_TOPUP = Math.floor(((CARD_FEE_MIN / CARD_FEE_RATE) * 100) + 1e-9) / 100;

export function roundToCents(value: number): number {
    return Math.round(Number((value * 100).toFixed(6))) / 100;
}

export function ceilToCents(value: number): number {
    return Math.ceil(Number((value * 100).toFixed(6))) / 100;
}

export type VatPreset = {
    id: string;
    label: string;
    rate: number;
};

export const VAT_PRESETS: VatPreset[] = [
    { id: 'austria', label: 'Austria — 20%', rate: 0.2 },
    { id: 'belgium', label: 'Belgium — 21%', rate: 0.21 },
    { id: 'bulgaria', label: 'Bulgaria — 20%', rate: 0.2 },
    { id: 'croatia', label: 'Croatia — 25%', rate: 0.25 },
    { id: 'cyprus', label: 'Cyprus — 19%', rate: 0.19 },
    { id: 'czechia', label: 'Czechia — 21%', rate: 0.21 },
    { id: 'denmark', label: 'Denmark — 25%', rate: 0.25 },
    { id: 'estonia', label: 'Estonia — 24%', rate: 0.24 },
    { id: 'finland', label: 'Finland — 25.5%', rate: 0.255 },
    { id: 'france', label: 'France — 20%', rate: 0.2 },
    { id: 'germany', label: 'Germany — 19%', rate: 0.19 },
    { id: 'greece', label: 'Greece — 24%', rate: 0.24 },
    { id: 'hungary', label: 'Hungary — 27%', rate: 0.27 },
    { id: 'ireland', label: 'Ireland — 23%', rate: 0.23 },
    { id: 'italy', label: 'Italy — 22%', rate: 0.22 },
    { id: 'latvia', label: 'Latvia — 21%', rate: 0.21 },
    { id: 'lithuania', label: 'Lithuania — 21%', rate: 0.21 },
    { id: 'luxembourg', label: 'Luxembourg — 17%', rate: 0.17 },
    { id: 'malta', label: 'Malta — 18%', rate: 0.18 },
    { id: 'netherlands', label: 'Netherlands — 21%', rate: 0.21 },
    { id: 'poland', label: 'Poland — 23%', rate: 0.23 },
    { id: 'portugal', label: 'Portugal — 23%', rate: 0.23 },
    { id: 'romania', label: 'Romania — 21%', rate: 0.21 },
    { id: 'slovakia', label: 'Slovakia — 23%', rate: 0.23 },
    { id: 'slovenia', label: 'Slovenia — 22%', rate: 0.22 },
    { id: 'spain', label: 'Spain — 21%', rate: 0.21 },
    { id: 'sweden', label: 'Sweden — 25%', rate: 0.25 },
    { id: 'norway', label: 'Norway — 25%', rate: 0.25 },
    { id: 'switzerland', label: 'Switzerland — 8.1%', rate: 0.081 },
    { id: 'united-kingdom', label: 'United Kingdom — 20%', rate: 0.2 },
    { id: 'eu-minimum', label: 'EU minimum — 15%', rate: 0.15 },
    { id: 'none', label: 'No VAT — 0%', rate: 0 },
];

export const DEFAULT_VAT_PRESET_ID = 'germany';

const COUNTRY_TO_VAT_PRESET: Record<string, string> = {
    AT: 'austria',
    BE: 'belgium',
    BG: 'bulgaria',
    HR: 'croatia',
    CY: 'cyprus',
    CZ: 'czechia',
    DK: 'denmark',
    EE: 'estonia',
    FI: 'finland',
    FR: 'france',
    DE: 'germany',
    GR: 'greece',
    HU: 'hungary',
    IE: 'ireland',
    IT: 'italy',
    LV: 'latvia',
    LT: 'lithuania',
    LU: 'luxembourg',
    MT: 'malta',
    NL: 'netherlands',
    PL: 'poland',
    PT: 'portugal',
    RO: 'romania',
    SK: 'slovakia',
    SI: 'slovenia',
    ES: 'spain',
    SE: 'sweden',
    NO: 'norway',
    CH: 'switzerland',
    GB: 'united-kingdom',
    UK: 'united-kingdom',
};

/**
 * Extracts the ISO 3166-1 country code from a BCP 47 locale tag such as
 * "de-DE" or "zh-Hans-CN". Returns null when the tag has no region subtag.
 */
export function countryCodeFromLocale(locale: string): string | null {
    const parts = locale.replace(/_/g, '-').split('-').filter(Boolean);
    for (let index = 1; index < parts.length; index += 1) {
        const part = parts[index];
        if (/^[A-Za-z]{2}$/.test(part)) {
            return part.toUpperCase();
        }
    }
    return null;
}

/**
 * Picks the VAT preset matching the browser's preferred language country,
 * falling back to Germany when no country can be determined.
 */
export function detectVatPresetFromLanguages(languages: readonly string[]): VatPreset {
    for (const language of languages) {
        const countryCode = countryCodeFromLocale(language);
        const presetId = countryCode ? COUNTRY_TO_VAT_PRESET[countryCode] : undefined;
        if (presetId) {
            const preset = VAT_PRESETS.find(item => item.id === presetId);
            if (preset) return preset;
        }
    }

    return VAT_PRESETS.find(item => item.id === DEFAULT_VAT_PRESET_ID) ?? VAT_PRESETS[0];
}

export type TopupCalculation = {
    topup: number;
    fee: number;
    percentageFee: number;
    feeIsMinimum: boolean;
    effectiveFeeRate: number;
    vatRate: number;
    vat: number;
    taxableBase: number;
    totalSpend: number;
    credits: number;
    effectiveOverhead: number;
    creditsPerDollar: number;
    belowSweetSpot: boolean;
    shortfallToSweetSpot: number;
};

export function calculateTopup(rawAmount: number, vatRate: number): TopupCalculation {
    const topup = roundToCents(
        Math.max(MIN_TOPUP, Number.isFinite(rawAmount) ? rawAmount : MIN_TOPUP),
    );
    const safeVatRate = Math.max(0, Number.isFinite(vatRate) ? vatRate : 0);
    const percentageFee = topup * CARD_FEE_RATE;
    const feeIsMinimum = percentageFee < CARD_FEE_MIN;
    // OpenRouter's percentage fee rounds up to the next cent ($14.55 × 5.5% = $0.80025 → $0.81).
    const fee = Math.max(roundToCents(CARD_FEE_MIN), ceilToCents(percentageFee));
    const taxableBase = roundToCents(topup + fee);
    const vat = roundToCents(taxableBase * safeVatRate);
    const totalSpend = roundToCents(topup + fee + vat);

    return {
        topup,
        fee,
        percentageFee,
        feeIsMinimum,
        effectiveFeeRate: fee / topup,
        vatRate: safeVatRate,
        vat,
        taxableBase,
        totalSpend,
        credits: topup,
        effectiveOverhead: totalSpend / topup - 1,
        creditsPerDollar: topup / totalSpend,
        belowSweetSpot: topup < SWEET_SPOT_TOPUP,
        shortfallToSweetSpot: Math.max(0, SWEET_SPOT_TOPUP - topup),
    };
}

export function formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);
}

export function formatPercent(value: number, digits = 1): string {
    return `${(value * 100).toFixed(digits)}%`;
}

export function formatVatPercent(vatRate: number): string {
    const percent = vatRate * 100;
    return `${Number.isInteger(percent) ? percent.toFixed(0) : percent.toFixed(1)}%`;
}

export function clampVatRate(percent: number): number {
    if (!Number.isFinite(percent)) return 0;
    return Math.min(100, Math.max(0, percent)) / 100;
}

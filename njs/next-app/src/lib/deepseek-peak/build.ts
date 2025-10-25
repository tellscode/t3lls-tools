const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

export const BUILD_BUCKETS = [
    { key: '1m', duration: MINUTE },
    { key: '5m', duration: 5 * MINUTE },
    { key: '10m', duration: 10 * MINUTE },
    { key: '30m', duration: 30 * MINUTE },
    { key: '1h', duration: HOUR },
    { key: '2h', duration: 2 * HOUR },
    { key: '3h', duration: 3 * HOUR },
    { key: '6h', duration: 6 * HOUR },
    { key: '12h', duration: 12 * HOUR },
    { key: '18h', duration: 18 * HOUR },
    { key: '24h', duration: 24 * HOUR },
    { key: '36h', duration: 36 * HOUR },
    { key: '48h', duration: 48 * HOUR },
    { key: '60h', duration: 60 * HOUR },
] as const;

export type BuildBucketKey = (typeof BUILD_BUCKETS)[number]['key'];

export function getBuildBucket(remaining: number | null): BuildBucketKey {
    if (remaining === null) return '60h';

    // Round to the nearest bucket: 1h31m -> 2h, 1h29m -> 1h.
    // Ties round up to the roomier bucket.
    const clamped = Math.max(0, remaining);
    let chosen: (typeof BUILD_BUCKETS)[number] = BUILD_BUCKETS[0];
    for (const bucket of BUILD_BUCKETS) {
        const distance = Math.abs(clamped - bucket.duration);
        const chosenDistance = Math.abs(clamped - chosen.duration);
        if (distance <= chosenDistance) chosen = bucket;
    }
    return chosen.key;
}

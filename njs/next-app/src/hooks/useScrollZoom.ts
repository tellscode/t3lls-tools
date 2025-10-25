import { useCallback, useEffect, useState } from 'react';
import type { RefObject } from 'react';

type ScrollZoomState = {
    progress: number;
    reduceMotion: boolean;
    resetToTop: () => void;
};

export function useScrollZoom(
    trackRef: RefObject<HTMLDivElement>,
    enabled = true,
): ScrollZoomState {
    const [progress, setProgress] = useState(0);
    const [reduceMotion, setReduceMotion] = useState(false);

    useEffect(() => {
        const query = window.matchMedia('(prefers-reduced-motion: reduce)');
        const sync = () => setReduceMotion(query.matches);

        sync();
        query.addEventListener('change', sync);
        return () => query.removeEventListener('change', sync);
    }, []);

    useEffect(() => {
        if (reduceMotion || !enabled) {
            setProgress(0);
            return;
        }

        let frame = 0;

        const measure = () => {
            frame = 0;
            const track = trackRef.current;
            if (!track) return;

            const distance = track.offsetHeight - window.innerHeight;
            if (distance <= 0) {
                setProgress(0);
                return;
            }

            const raw = Math.min(1, Math.max(0, -track.getBoundingClientRect().top / distance));
            setProgress(previous => (Math.abs(previous - raw) < 0.0005 ? previous : raw));
        };

        const requestMeasure = () => {
            if (frame) return;
            frame = window.requestAnimationFrame(measure);
        };

        measure();
        window.addEventListener('scroll', requestMeasure, { passive: true });
        window.addEventListener('resize', requestMeasure);

        return () => {
            if (frame) window.cancelAnimationFrame(frame);
            window.removeEventListener('scroll', requestMeasure);
            window.removeEventListener('resize', requestMeasure);
        };
    }, [enabled, reduceMotion, trackRef]);

    const resetToTop = useCallback(() => {
        const track = trackRef.current;
        if (track) {
            const top = window.scrollY + track.getBoundingClientRect().top;
            window.scrollTo(0, Math.max(0, top));
        }
        setProgress(0);
    }, [trackRef]);

    return { progress, reduceMotion, resetToTop };
}

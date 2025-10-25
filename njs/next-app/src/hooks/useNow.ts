import { useEffect, useState } from 'react';

/**
 * A shared whole-second clock. Ticking more often than once a second lets the
 * phase flip close to the exact boundary without rerendering on every poll.
 */
export function useNow() {
    const [now, setNow] = useState<number | null>(null);

    useEffect(() => {
        const tick = () => setNow(Math.floor(Date.now() / 1000) * 1000);
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') tick();
        };

        tick();
        const interval = window.setInterval(tick, 200);
        document.addEventListener('visibilitychange', onVisibilityChange);
        window.addEventListener('focus', tick);

        return () => {
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisibilityChange);
            window.removeEventListener('focus', tick);
        };
    }, []);

    return now;
}

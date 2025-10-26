type VatFlagProps = {
    id: string;
};

type Band = [color: string, weight?: number];

const EU_STARS = Array.from({ length: 12 }, (_, index) => {
    const angle = (index / 12) * Math.PI * 2 - Math.PI / 2;
    return {
        x: 30 + Math.cos(angle) * 11,
        y: 20 + Math.sin(angle) * 11,
    };
});

function starPoints(outerRadius: number, innerRadius: number): string {
    return Array.from({ length: 10 }, (_, index) => {
        const radius = index % 2 === 0 ? outerRadius : innerRadius;
        const angle = (index / 10) * Math.PI * 2 - Math.PI / 2;
        return `${(Math.cos(angle) * radius).toFixed(2)},${(Math.sin(angle) * radius).toFixed(2)}`;
    }).join(' ');
}

const EU_STAR_POINTS = starPoints(2.2, 0.95);

function HorizontalFlag({ bands }: { bands: Band[] }) {
    const total = bands.reduce((sum, [, weight = 1]) => sum + weight, 0);
    let offset = 0;

    return (
        <>
            {bands.map(([color, weight = 1], index) => {
                const height = (weight / total) * 40;
                const rect = (
                    <rect key={index} y={offset} width="60" height={height} fill={color} />
                );
                offset += height;
                return rect;
            })}
        </>
    );
}

function VerticalFlag({ bands }: { bands: Band[] }) {
    const total = bands.reduce((sum, [, weight = 1]) => sum + weight, 0);
    let offset = 0;

    return (
        <>
            {bands.map(([color, weight = 1], index) => {
                const width = (weight / total) * 60;
                const rect = (
                    <rect key={index} x={offset} width={width} height="40" fill={color} />
                );
                offset += width;
                return rect;
            })}
        </>
    );
}

function NordicCross({
    background,
    cross,
    outer,
    offsetX = 22,
}: {
    background: string;
    cross: string;
    outer?: string;
    offsetX?: number;
}) {
    const outerWidth = outer ? 14 : 8;
    const crossWidth = outer ? 6 : 8;

    return (
        <>
            <rect width="60" height="40" fill={background} />
            {outer && (
                <>
                    <rect x={offsetX - outerWidth / 2} width={outerWidth} height="40" fill={outer} />
                    <rect y={20 - outerWidth / 2} width="60" height={outerWidth} fill={outer} />
                </>
            )}
            <rect x={offsetX - crossWidth / 2} width={crossWidth} height="40" fill={cross} />
            <rect y={20 - crossWidth / 2} width="60" height={crossWidth} fill={cross} />
        </>
    );
}

export default function VatFlag({ id }: VatFlagProps) {
    if (id === 'none' || id === 'custom') return null;

    return (
        <svg viewBox="0 0 60 40" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
            {id === 'austria' && (
                <HorizontalFlag bands={[['#c8102e'], ['#ffffff'], ['#c8102e']]} />
            )}
            {id === 'belgium' && (
                <VerticalFlag bands={[['#000000'], ['#fae042'], ['#ed2939']]} />
            )}
            {id === 'bulgaria' && (
                <HorizontalFlag bands={[['#ffffff'], ['#00966e'], ['#d62612']]} />
            )}
            {id === 'croatia' && (
                <>
                    <HorizontalFlag bands={[['#ff0000'], ['#ffffff'], ['#171796']]} />
                    <path
                        d="M24 14h12v8c0 4-3 6-6 7-3-1-6-3-6-7z"
                        fill="#ffffff"
                        stroke="#d00000"
                        strokeWidth="0.8"
                    />
                    <rect x="27" y="16" width="2" height="2" fill="#d00000" />
                    <rect x="31" y="16" width="2" height="2" fill="#d00000" />
                    <rect x="29" y="18" width="2" height="2" fill="#d00000" />
                    <rect x="27" y="20" width="2" height="2" fill="#d00000" />
                    <rect x="31" y="20" width="2" height="2" fill="#d00000" />
                </>
            )}
            {id === 'cyprus' && (
                <>
                    <rect width="60" height="40" fill="#ffffff" />
                    <path
                        d="M18 22l5-5 5 1 3-4 7 2 4 5-3 3-5-1-4 4-6-1-4 2z"
                        fill="#d57800"
                    />
                </>
            )}
            {id === 'czechia' && (
                <>
                    <rect width="60" height="20" fill="#ffffff" />
                    <rect y="20" width="60" height="20" fill="#d7141a" />
                    <path d="M0 0v40l28-20z" fill="#11457e" />
                </>
            )}
            {id === 'denmark' && (
                <>
                    <rect width="60" height="40" fill="#c8102e" />
                    <rect x="17" width="8" height="40" fill="#ffffff" />
                    <rect y="16" width="60" height="8" fill="#ffffff" />
                </>
            )}
            {id === 'estonia' && (
                <HorizontalFlag bands={[['#0072ce'], ['#000000'], ['#ffffff']]} />
            )}
            {id === 'finland' && (
                <>
                    <rect width="60" height="40" fill="#ffffff" />
                    <rect x="18" width="8" height="40" fill="#003580" />
                    <rect y="16" width="60" height="8" fill="#003580" />
                </>
            )}
            {id === 'france' && (
                <VerticalFlag bands={[['#002395'], ['#ffffff'], ['#ed2939']]} />
            )}
            {id === 'germany' && (
                <HorizontalFlag bands={[['#000000'], ['#dd0000'], ['#ffce00']]} />
            )}
            {id === 'greece' && (
                <>
                    <HorizontalFlag
                        bands={[
                            ['#0d5eaf'],
                            ['#ffffff'],
                            ['#0d5eaf'],
                            ['#ffffff'],
                            ['#0d5eaf'],
                            ['#ffffff'],
                            ['#0d5eaf'],
                            ['#ffffff'],
                            ['#0d5eaf'],
                        ]}
                    />
                    <rect width="22" height="22.22" fill="#0d5eaf" />
                    <rect x="9.5" y="0" width="3" height="22.22" fill="#ffffff" />
                    <rect x="0" y="9.6" width="22" height="3" fill="#ffffff" />
                </>
            )}
            {id === 'hungary' && (
                <HorizontalFlag bands={[['#ce2939'], ['#ffffff'], ['#477050']]} />
            )}
            {id === 'ireland' && (
                <VerticalFlag bands={[['#169b62'], ['#ffffff'], ['#ff883e']]} />
            )}
            {id === 'italy' && (
                <VerticalFlag bands={[['#009246'], ['#ffffff'], ['#ce2b37']]} />
            )}
            {id === 'latvia' && (
                <HorizontalFlag bands={[['#9e3039', 2], ['#ffffff', 1], ['#9e3039', 2]]} />
            )}
            {id === 'lithuania' && (
                <HorizontalFlag bands={[['#fdb913'], ['#006a44'], ['#c1272d']]} />
            )}
            {id === 'luxembourg' && (
                <HorizontalFlag bands={[['#ea141d'], ['#ffffff'], ['#00a1de']]} />
            )}
            {id === 'malta' && (
                <>
                    <VerticalFlag bands={[['#ffffff'], ['#d80000']]} />
                    <rect x="5" y="5" width="12" height="12" fill="#c8c8c8" />
                    <rect x="9.5" y="5" width="3" height="12" fill="#8a8a8a" />
                    <rect x="5" y="9.5" width="12" height="3" fill="#8a8a8a" />
                </>
            )}
            {id === 'netherlands' && (
                <HorizontalFlag bands={[['#ae1c28'], ['#ffffff'], ['#21468b']]} />
            )}
            {id === 'poland' && (
                <HorizontalFlag bands={[['#ffffff'], ['#dc143c']]} />
            )}
            {id === 'portugal' && (
                <>
                    <VerticalFlag bands={[['#006600', 2], ['#ff0000', 3]]} />
                    <circle cx="24" cy="20" r="7" fill="none" stroke="#ffcc00" strokeWidth="2" />
                    <path d="M21 16h6v6c0 2-1.5 3-3 3.5-1.5-.5-3-1.5-3-3.5z" fill="#ffffff" stroke="#003399" strokeWidth="1" />
                </>
            )}
            {id === 'romania' && (
                <VerticalFlag bands={[['#002b7f'], ['#fcd116'], ['#ce1126']]} />
            )}
            {id === 'slovakia' && (
                <>
                    <HorizontalFlag bands={[['#ffffff'], ['#0b4ea2'], ['#ee1c25']]} />
                    <path
                        d="M24 13h12v9c0 3-2 5-6 6-4-1-6-3-6-6z"
                        fill="#ffffff"
                        stroke="#ee1c25"
                        strokeWidth="0.8"
                    />
                    <rect x="28.5" y="15" width="3" height="10" fill="#ee1c25" />
                    <rect x="26" y="18" width="8" height="3" fill="#ee1c25" />
                </>
            )}
            {id === 'slovenia' && (
                <>
                    <HorizontalFlag bands={[['#ffffff'], ['#005da4'], ['#ed1c24']]} />
                    <path
                        d="M8 5h10v8c0 3-2 5-5 6-3-1-5-3-5-6z"
                        fill="#005da4"
                        stroke="#ffffff"
                        strokeWidth="0.8"
                    />
                    <path d="M10 15l3-5 3 5z" fill="#ffffff" />
                </>
            )}
            {id === 'spain' && (
                <HorizontalFlag bands={[['#aa151b', 1], ['#f1bf00', 2], ['#aa151b', 1]]} />
            )}
            {id === 'sweden' && (
                <NordicCross background="#006aa7" cross="#fecc00" />
            )}
            {id === 'norway' && (
                <NordicCross background="#ba0c2f" outer="#ffffff" cross="#00205b" />
            )}
            {id === 'switzerland' && (
                <>
                    <rect width="60" height="40" fill="#d52b1e" />
                    <rect x="25" y="10" width="10" height="20" fill="#ffffff" />
                    <rect x="18" y="15" width="24" height="10" fill="#ffffff" />
                </>
            )}
            {id === 'united-kingdom' && (
                <>
                    <rect width="60" height="40" fill="#012169" />
                    <path d="M0 0l60 40M60 0L0 40" stroke="#ffffff" strokeWidth="8" />
                    <path d="M0 0l60 40M60 0L0 40" stroke="#c8102e" strokeWidth="4" />
                    <path d="M30 0v40M0 20h60" stroke="#ffffff" strokeWidth="12" />
                    <path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth="7" />
                </>
            )}
            {id === 'eu-minimum' && (
                <>
                    <rect width="60" height="40" fill="#003399" />
                    {EU_STARS.map((star, index) => (
                        <polygon
                            key={index}
                            points={EU_STAR_POINTS}
                            fill="#ffcc00"
                            transform={`translate(${star.x.toFixed(2)} ${star.y.toFixed(2)})`}
                        />
                    ))}
                </>
            )}
        </svg>
    );
}

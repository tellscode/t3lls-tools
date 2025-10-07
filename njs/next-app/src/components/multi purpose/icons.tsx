type IconName = 'arrow-up-right' | 'certificate' | 'check' | 'clock' | 'copy' | 'database' | 'github' | 'info' | 'pause' | 'play' | 'rotate' | 'settings' | 'shuffle' | 'spark' | 'terminal' | 'tooth' | 'upload' | 'x';

type IconProps = {
    name: IconName;
    size?: number;
    strokeWidth?: number;
    className?: string;
};

export default function Icon({ name, size = 18, strokeWidth = 1.8, className }: IconProps) {
    const commonProps = {
        fill: 'none',
        stroke: 'currentColor',
        strokeLinecap: 'round' as const,
        strokeLinejoin: 'round' as const,
        strokeWidth,
    };

    const paths = {
        'arrow-up-right': <><path d="M5 19 19 5" /><path d="M8 5h11v11" /></>,
        certificate: <><circle cx="12" cy="8" r="4.5" /><path d="m9.5 12.1-1 7.4 3.5-2 3.5 2-1-7.4" /></>,
        check: <path d="m5 12 4 4L19 6" />,
        clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
        copy: <><rect x="8" y="8" width="10" height="10" rx="1.5" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
        database: <><ellipse cx="12" cy="5.5" rx="7" ry="3" /><path d="M5 5.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" /><path d="M5 11.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" /></>,
        github: <><path d="M15 22v-3.9c0-1.1-.4-1.8-1-2.4 3.3-.4 6.8-1.6 6.8-7.2 0-1.6-.6-2.9-1.6-3.9.2-.4.7-1.9-.2-3.9 0 0-1.3-.4-4.1 1.5a14.1 14.1 0 0 0-7.5 0C4.6.3 3.3.7 3.3.7c-.9 2-.4 3.5-.2 3.9-1 1-1.6 2.3-1.6 3.9 0 5.6 3.5 6.8 6.8 7.2-.4.4-.8 1-.9 2v4.3" /><path d="M8 19c-3.7 1.7-3.7-1.7-5.2-1.7" /></>,
        info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 7.5h.01" /></>,
        pause: <><rect x="7" y="5" width="3" height="14" rx="1" /><rect x="14" y="5" width="3" height="14" rx="1" /></>,
        play: <path d="m8 5 10 7-10 7V5Z" />,
        rotate: <><path d="M4 9a8 8 0 0 1 13.5-3L20 8" /><path d="M20 4v4h-4" /><path d="M20 15a8 8 0 0 1-13.5 3L4 16" /><path d="M4 20v-4h4" /></>,
        settings: <><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" /><path d="m19.4 15 .1.1a1.8 1.8 0 0 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3 .8v.2a1.8 1.8 0 0 1-3.6 0v-.2a1.8 1.8 0 0 0-3-.8l-.1.1a1.8 1.8 0 0 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-.8-3h-.2a1.8 1.8 0 0 1 0-3.6H4a1.8 1.8 0 0 0 .8-3l-.1-.1a1.8 1.8 0 0 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3-.8v-.2a1.8 1.8 0 0 1 3.6 0v.2a1.8 1.8 0 0 0 3 .8l.1-.1a1.8 1.8 0 0 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 .8 3h.2a1.8 1.8 0 0 1 0 3.6h-.2a1.8 1.8 0 0 0-.8 3Z" /></>,
        shuffle: <><path d="M4 7h2.5c3.5 0 4.5 10 8 10H20" /><path d="m17 14 3 3-3 3" /><path d="M4 17h2.5c1.2 0 2-1 2.6-2.1M15.2 9.1C16 7.9 16.9 7 18.5 7H20" /><path d="m17 4 3 3-3 3" /></>,
        spark: <><path d="m12 3 1.4 5.6L19 10l-5.6 1.4L12 17l-1.4-5.6L5 10l5.6-1.4L12 3Z" /><path d="m19 16 .6 2.4L22 19l-2.4.6L19 22l-.6-2.4L16 19l2.4-.6L19 16Z" /></>,
        terminal: <><path d="m5 7 4 5-4 5" /><path d="M12 17h7" /></>,
        tooth: <path d="M7.5 4.5C9.2 3.2 10.8 4 12 4s2.8-.8 4.5.5c2.3 1.8 2.4 5.3 1.5 8.1-.8 2.5-1.5 6.9-3.1 6.9-1.2 0-1.5-3.7-2.9-3.7s-1.7 3.7-2.9 3.7c-1.6 0-2.3-4.4-3.1-6.9-.9-2.8-.8-6.3 1.5-8.1Z" />,
        upload: <><path d="M12 15V4" /><path d="m8 8 4-4 4 4" /><path d="M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" /></>,
        x: <><path d="m6 6 12 12M18 6 6 18" /></>,
    };

    return (
        <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...commonProps}>
            {paths[name]}
        </svg>
    );
}

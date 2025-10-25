import styles from './deepseek-peak.module.scss';

type CycleButtonProps = {
    label: string;
    onClick: () => void;
};

export default function CycleButton({ label, onClick }: CycleButtonProps) {
    return (
        <button
            type="button"
            className={styles.cycleButton}
            aria-label={label}
            title={label}
            onClick={onClick}
        >
            <svg viewBox="0 0 20 20" aria-hidden="true">
                <path
                    d="M15.6 8.2A6.1 6.1 0 0 0 5 6.4M4.4 11.8A6.1 6.1 0 0 0 15 13.6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                />
                <path
                    d="M15.8 5.2v3.3h-3.3M4.2 14.8v-3.3h3.3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        </button>
    );
}

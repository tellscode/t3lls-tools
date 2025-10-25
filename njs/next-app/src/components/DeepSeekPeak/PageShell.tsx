import Link from 'next/link';
import type { ReactNode, RefObject } from 'react';
import type { Copy, Locale } from '../../lib/deepseek-peak/types';
import styles from './deepseek-peak.module.scss';

export type Theme = 'light' | 'dark';

type PageShellProps = {
    locale: Locale;
    theme: Theme;
    copy: Copy;
    onLocaleChange: (locale: Locale) => void;
    onThemeChange: (theme: Theme) => void;
    trackRef: RefObject<HTMLDivElement>;
    children: ReactNode;
};

function ArrowLeftIcon() {
    return (
        <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M9.5 3.5 5 8l4.5 4.5M5.5 8H13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function ArrowUpRightIcon() {
    return (
        <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function SunIcon() {
    return (
        <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8" r="2.7" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
    );
}

function MoonIcon() {
    return (
        <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M13.1 9.9A5.4 5.4 0 0 1 6.1 2.9a5.4 5.4 0 1 0 7 7Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

export default function PageShell({
    locale,
    theme,
    copy,
    onLocaleChange,
    onThemeChange,
    trackRef,
    children,
}: PageShellProps) {
    const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark';
    const themeActionLabel = nextTheme === 'light' ? copy.brand.toLight : copy.brand.toDark;

    return (
        <div
            className={`${styles.dsPage} ${theme === 'dark' ? styles.dsPageDark : ''}`}
            lang={locale === 'zh' ? 'zh-CN' : 'en'}
        >
            <div className={styles.scrollTrack} ref={trackRef}>
                <div className={styles.stage}>
                    <header className={styles.shellHeader}>
                        <Link href="/" className={styles.brand} aria-label={`t3lls ${copy.brand.name}`}>
                            <span className={styles.brandWordmark}>
                                <img src="https://t3lls.com/data/media/icons/t3lls/t3lls.svg" alt="t3lls" />
                            </span>
                            <span className={styles.brandSub}>{copy.brand.name}</span>
                        </Link>

                        <div className={styles.headerActions}>
                            <Link href="/" className={styles.backLink} aria-label={copy.brand.back}>
                                <ArrowLeftIcon />
                                <span>{copy.brand.back}</span>
                            </Link>

                            <button
                                type="button"
                                className={styles.themeToggle}
                                onClick={() => onThemeChange(nextTheme)}
                                aria-label={`${copy.brand.themeLabel}: ${themeActionLabel}`}
                                title={themeActionLabel}
                            >
                                {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
                            </button>

                            <div className={styles.langSwitch} role="group" aria-label={copy.brand.languageLabel}>
                                <button
                                    type="button"
                                    className={`${styles.langButton} ${locale === 'en' ? styles.langButtonActive : ''}`}
                                    aria-pressed={locale === 'en'}
                                    onClick={() => onLocaleChange('en')}
                                >
                                    EN
                                </button>
                                <button
                                    type="button"
                                    className={`${styles.langButton} ${locale === 'zh' ? styles.langButtonActive : ''}`}
                                    aria-pressed={locale === 'zh'}
                                    onClick={() => onLocaleChange('zh')}
                                >
                                    中文
                                </button>
                            </div>
                        </div>
                    </header>

                    <main className={styles.stageMain}>{children}</main>

                    <footer className={styles.stageFooter}>
                        <div className={styles.footerBrand}>
                            <span className={styles.footerMark}>
                                <img src="/t3.svg" alt="" />
                            </span>
                            <span>{copy.footer.builtBy}</span>
                        </div>

                        <div className={styles.footerCenter}>
                            <span className={styles.footerCoverage}>{copy.footer.coverage}</span>
                            <details className={styles.sources}>
                                <summary>{copy.footer.sourcesLabel}</summary>
                                <div className={styles.sourcesPanel}>
                                    <strong>{copy.footer.sourcesLabel}</strong>
                                    {copy.footer.sources.map(source => (
                                        <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
                                            <span>{source.label}</span>
                                            <ArrowUpRightIcon />
                                        </a>
                                    ))}
                                    <p>{copy.footer.note}</p>
                                </div>
                            </details>
                        </div>

                        <span className={styles.footerUnofficial}>{copy.footer.unofficial}</span>
                    </footer>
                </div>
            </div>
        </div>
    );
}

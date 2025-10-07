import styles from './footer.module.scss';

type FooterProps = {
    left?: string;
    right?: string;
    background?: string;
    foreground?: string;
};

export default function Footer({ left = 't3lls / software tools', right = 'local workspace' }: FooterProps) {

    return (
        <footer className={styles.footer}>
            <div className={styles.footerInner}>
                <span>t3lls | Software Solutions</span>
                <a className={styles.footerMark} href="https://t3lls.com" aria-label="Visit t3lls.com">
                    <img src="/t3.svg" alt="t3lls logo" />
                </a>
                <span>&copy; t3lls by Tell Hensel</span>
            </div>
        </footer>
    );
}

import Link from 'next/link';
import { useRouter } from 'next/router';
import type { CSSProperties } from 'react';
import Icon from './icons';
import styles from './header.module.scss';

type HeaderProps = {
    title: string;
    background?: string;
    foreground?: string;
};

const navigation = [
    { href: '/', label: 'Index' },
    { href: '/commit', label: 'Commit' },
    { href: '/timer', label: 'Timer' },
    { href: '/react-library', label: 'Library' },
];

export default function Header({ title, background }: HeaderProps) {
    const router = useRouter();

    return (
        <header className={styles.header} style={{ '--accent': background || 'var(--amber)' } as CSSProperties}>
            <div className={styles.headerInner}>
                <Link href="/" className={styles.brand} aria-label="t3lls tools home">
                    <span className={styles.brandMark}><img src="https://t3lls.com/data/media/icons/t3lls/t3lls.svg" alt="t3lls" /></span>
                </Link>
                <div className={styles.titleBlock}>
                    <span className={styles.eyebrow}>WORKSPACE / ACTIVE TOOL</span>
                    <h1>{title}</h1>
                </div>
                <nav className={styles.navigation} aria-label="Tool navigation">
                    {navigation.map(item => (
                        <Link key={item.href} href={item.href} className={router.pathname === item.href ? styles.active : ''}>
                            {item.label}
                        </Link>
                    ))}
                </nav>
                <Icon name="spark" size={20} className={styles.spark} />
            </div>
        </header>
    );
}

import Head from 'next/head';
import OpenRouterTopup from '../components/OpenRouterTopup/OpenRouterTopup';

export default function OpenRouterTopupPage() {
    return (
        <>
            <Head>
                <title>OpenRouter Top-Up Sweetspot — Card Fee + VAT Calculator</title>
                <meta
                    name="description"
                    content="Find the OpenRouter card top-up sweet spot with 5.5% fee, $0.80 minimum fee, and customizable VAT presets. Unofficial calculator, not associated with OpenRouter."
                />
                <meta name="theme-color" content="#03080a" />
                <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
                <link rel="icon" href="https://t3lls.com/data/media/t3.ico" />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap"
                    rel="stylesheet"
                />
            </Head>
            <OpenRouterTopup />
        </>
    );
}

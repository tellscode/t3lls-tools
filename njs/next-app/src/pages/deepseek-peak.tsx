import Head from 'next/head';
import DeepSeekPeak from '../components/DeepSeekPeak/DeepSeekPeak';

export default function DeepSeekPeakPage() {
    return (
        <>
            <Head>
                <title>DeepSeek Peak Hours — Live Rate Clock</title>
                <meta
                    name="description"
                    content="See whether DeepSeek is in peak or off-peak rates right now, when the rate changes next, and how the UTC schedule looks in your timezone."
                />
                <meta name="theme-color" content="#070b18" />
                <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
                <link rel="icon" href="https://t3lls.com/data/media/t3.ico" />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+SC:wght@400;500;600;700&display=swap"
                    rel="stylesheet"
                />
            </Head>
            <DeepSeekPeak />
        </>
    );
}

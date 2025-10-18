import Head from 'next/head';
import IcoConverter from '../components/IcoConverter/IcoConverter';

export default function PngSvgToIcoPage() {
    return <>
        <Head>
            <title>PNG & SVG to ICO — t3lls Tools</title>
            <meta name="description" content="Convert PNG or SVG images into multi-resolution ICO files privately in your browser." />
            <link rel="icon" href="https://t3lls.com/data/media/t3.ico" />
        </Head>
        <IcoConverter />
    </>;
}

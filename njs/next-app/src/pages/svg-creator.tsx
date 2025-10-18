import Head from 'next/head';
import SvgCreator from '../components/SvgCreator/SvgCreator';

export default function SvgCreatorPage() {
    return (
        <>
            <Head>
                <title>SVG Tile Creator</title>
                <meta name="description" content="Design a tile grid, paint a palette, frame your artwork, and export an SVG or PNG." />
                <link rel="icon" href="https://t3lls.com/data/media/t3.ico" />
            </Head>
            <SvgCreator />
        </>
    );
}

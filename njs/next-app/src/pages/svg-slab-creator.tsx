import Head from 'next/head';
import SvgSlabCreator from '../components/SvgSlabCreator/SvgSlabCreator';

export default function SvgSlabCreatorPage() {
    return (
        <>
            <Head>
                <title>SVG Slab Creator</title>
                <meta name="description" content="Create and export a see-through isometric block made of evenly spaced slabs." />
                <link rel="icon" href="https://t3lls.com/data/media/t3.ico" />
            </Head>
            <SvgSlabCreator />
        </>
    );
}

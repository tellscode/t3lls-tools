import Head from 'next/head';
import type { GetStaticProps } from 'next';
import ReactLibrary from '../components/ReactLibrary/ReactLibrary';
import { getReactLibrary } from '../data/react-library';
import type { ReactLibraryMetadata } from '../data/react-library';

type ReactLibraryPageProps = {
    entries: ReactLibraryMetadata[];
};

export const getStaticProps: GetStaticProps<ReactLibraryPageProps> = async () => {
    const entries = await getReactLibrary();
    return { props: { entries: entries.map(({ code, ...metadata }) => metadata) } };
};

export default function ReactLibraryPage({ entries }: ReactLibraryPageProps) {
    return (
        <>
            <Head>
                <title>React Library | t3lls Tools</title>
                <meta name="description" content="Search React components, pages, inputs, outputs, examples, and usage across t3lls projects." />
                <link rel="icon" href="https://t3lls.com/data/media/t3.ico" />
            </Head>
            <ReactLibrary entries={entries} />
        </>
    );
}

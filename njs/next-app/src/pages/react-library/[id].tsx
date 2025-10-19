import Head from 'next/head';
import Link from 'next/link';
import type { GetStaticPaths, GetStaticProps } from 'next';
import type { ReactLibraryMetadata } from '../../data/react-library';
import { getReactLibrary } from '../../data/react-library';
import { describeUsage } from '../../data/describe-usage';
import Footer from '../../components/multi purpose/footer';
import Header from '../../components/multi purpose/header';
import LiveModulePreview, { hasLivePreview } from '../../components/ReactLibrary/LiveModulePreview';
import styles from '../../components/ReactLibrary/react-library-detail.module.scss';

type ReactModuleDetailProps = {
    entry: ReactLibraryMetadata;
    sourceCode: string;
};

export const getStaticPaths: GetStaticPaths = async () => {
    const entries = await getReactLibrary();
    return {
        paths: entries.map(entry => ({ params: { id: entry.id } })),
        fallback: false,
    };
};

export const getStaticProps: GetStaticProps<ReactModuleDetailProps> = async context => {
    const id = context.params?.id;
    const entry = (await getReactLibrary()).find(item => item.id === id);
    if (!entry) return { notFound: true };

    const { code: sourceCode, ...metadata } = entry;
    return { props: { entry: metadata, sourceCode } };
};

export default function ReactModuleDetail({ entry, sourceCode }: ReactModuleDetailProps) {
    return (
        <div className={styles.shell}>
            <Head>
                <title>{entry.moduleName} | React Library</title>
                <meta name="description" content={entry.purpose} />
            </Head>
            <Header title="React Library" />
            <main className={styles.main}>
                <Link href="/react-library" className={styles.backLink}><span aria-hidden="true">&lt;-</span> Back to library</Link>

                <section className={styles.intro}>
                    <div>
                        <div className={styles.meta}><span>{entry.project}</span><span className={styles.kind}>{entry.kind}</span></div>
                        <h2>{entry.moduleName}</h2>
                    </div>
                    <p>{entry.purpose}</p>
                </section>

                <section className={styles.details} aria-label="Module details">
                    <div className={styles.detailBlock}>
                        <h3>Inputs</h3>
                        <p>{entry.inputs}</p>
                    </div>
                    <div className={styles.detailBlock}>
                        <h3>Outputs</h3>
                        <p>{entry.outputs}</p>
                    </div>
                    <div className={styles.detailBlock}>
                        <h3>Sample data</h3>
                        <p>{entry.sampleData}</p>
                    </div>
                    <div className={styles.detailBlock}>
                        <h3>Used for</h3>
                        <ul>{entry.usagePaths.map(usage => <li key={usage}>{describeUsage(entry, usage)}</li>)}</ul>
                    </div>
                    <div className={`${styles.detailBlock} ${styles.tagBlock}`}>
                        <h3>Tags</h3>
                        <div className={styles.tags}>{entry.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
                    </div>
                </section>

                {hasLivePreview(entry.id) && (
                    <section className={styles.section} aria-labelledby="live-preview-title">
                        <div className={styles.sectionHeading}><span>RUN IT</span><h3 id="live-preview-title">Live module</h3></div>
                        <div className={styles.preview}>
                            <LiveModulePreview entry={entry} />
                        </div>
                    </section>
                )}

                <section className={styles.section} aria-labelledby="source-code-title">
                    <div className={styles.sectionHeading}><span>IMPLEMENTATION</span><h3 id="source-code-title">Full source code</h3></div>
                    <pre className={styles.code}><code>{sourceCode}</code></pre>
                </section>
                <p className={styles.scopeNote}>A module preview is provided when the source can be mounted inside this tools app. Other sites are documented here with their complete source when available.</p>
            </main>
            <Footer left="t3lls / react library" right={entry.project} />
        </div>
    );
}

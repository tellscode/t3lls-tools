import { useState } from 'react';
import Link from 'next/link';
import type { ReactLibraryKind, ReactLibraryMetadata } from '../../data/react-library';
import { describeUsage } from '../../data/describe-usage';
import Footer from '../multi purpose/footer';
import Header from '../multi purpose/header';
import styles from './react-library.module.scss';

type KindFilter = 'all' | ReactLibraryKind;

const kindFilters: { value: KindFilter; label: string }[] = [
    { value: 'all', label: 'Everything' },
    { value: 'app', label: 'App shells' },
    { value: 'component', label: 'Components' },
    { value: 'page', label: 'Pages' },
    { value: 'segment', label: 'Segments' },
];

export default function ReactLibrary({ entries: reactLibrary }: { entries: ReactLibraryMetadata[] }) {
    const [query, setQuery] = useState('');
    const [project, setProject] = useState('all');
    const [kind, setKind] = useState<KindFilter>('all');
    const [tag, setTag] = useState<string | null>(null);

    const projects = Array.from(new Set(reactLibrary.map(entry => entry.project)));
    const projectCounts = projects.map(name => ({
        name,
        count: reactLibrary.filter(entry => entry.project === name).length,
    }));
    const normalizedQuery = query.trim().toLowerCase();
    const entries = reactLibrary.filter(entry => {
        const searchableText = [
            entry.project,
            entry.moduleName,
            entry.sourcePath,
            entry.purpose,
            entry.inputs,
            entry.outputs,
            entry.sampleData,
            ...entry.usagePaths,
            ...entry.tags,
        ].join(' ').toLowerCase();

        return (project === 'all' || entry.project === project)
            && (kind === 'all' || entry.kind === kind)
            && (!tag || entry.tags.includes(tag))
            && (!normalizedQuery || searchableText.includes(normalizedQuery));
    });

    function clearFilters() {
        setQuery('');
        setProject('all');
        setKind('all');
        setTag(null);
    }

    return (
        <div className={styles.shell}>
            <Header title="React Library" />
            <main className={styles.main}>
                <section className={styles.intro}>
                    <div>
                        <p className={styles.eyebrow}>WORKSPACE ATLAS / REACT</p>
                        <h2>What the code<br />is made of.</h2>
                    </div>
                    <p className={styles.introCopy}>
                        A searchable inventory of React components, routes, and inline interface segments across the local sites.
                    </p>
                </section>

                <div className={styles.overview} aria-live="polite">
                    <div><strong>{reactLibrary.length}</strong><span>catalog entries</span></div>
                    <div><strong>{projects.length}</strong><span>sites scanned</span></div>
                    <div><strong>{entries.length}</strong><span>matching filters</span></div>
                    <p>Inputs / outputs / sample data / where used</p>
                </div>

                <section className={styles.catalog} aria-label="React module catalog">
                    <aside className={styles.filters} aria-label="Catalog filters">
                        <div className={styles.searchGroup}>
                            <label htmlFor="library-search">Search the library</label>
                            <input
                                id="library-search"
                                type="search"
                                value={query}
                                placeholder="Name, tag, usage, input..."
                                onChange={event => setQuery(event.target.value)}
                            />
                        </div>

                        <div className={styles.filterGroup}>
                            <span className={styles.filterLabel}>Project</span>
                            <div className={styles.projectGroup} role="group" aria-label="Filter by project">
                                <button type="button" aria-pressed={project === 'all'} className={project === 'all' ? styles.projectActive : ''} onClick={() => setProject('all')}>
                                    <span>All projects</span><small>{reactLibrary.length}</small>
                                </button>
                                {projectCounts.map(item => (
                                    <button type="button" key={item.name} aria-pressed={project === item.name} className={project === item.name ? styles.projectActive : ''} onClick={() => setProject(item.name)}>
                                        <span>{item.name}</span><small>{item.count}</small>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className={styles.kindGroup} role="group" aria-label="Entry type">
                            {kindFilters.map(filter => (
                                <button
                                    key={filter.value}
                                    type="button"
                                    aria-pressed={kind === filter.value}
                                    className={kind === filter.value ? styles.kindActive : ''}
                                    onClick={() => setKind(filter.value)}
                                >
                                    {filter.label}
                                </button>
                            ))}
                        </div>

                        {(query || project !== 'all' || kind !== 'all' || tag) && (
                            <button type="button" className={styles.clearButton} onClick={clearFilters}>Clear filters <span aria-hidden="true">×</span></button>
                        )}
                        <p className={styles.filterNote}>Segments are inline page regions, not separately reusable components.</p>
                    </aside>

                    <div className={styles.results}>
                        {tag && (
                            <div className={styles.activeTag}>TAG / {tag}<button type="button" onClick={() => setTag(null)} aria-label={`Remove ${tag} tag filter`}>×</button></div>
                        )}
                        {entries.length ? (
                            <div className={styles.entryList}>
                                {entries.map((entry, index) => (
                                    <article className={styles.entry} key={entry.id}>
                                        <Link className={styles.entryMain} href={`/react-library/${entry.id}`} aria-label={`Open ${entry.moduleName} details`}>
                                            <div className={styles.entryHead}>
                                                <span className={styles.entryIndex}>{String(index + 1).padStart(2, '0')}</span>
                                                <div className={styles.entryTitle}>
                                                    <div className={styles.entryMeta}><span>{entry.project}</span><span className={`${styles.kindBadge} ${styles[entry.kind]}`}>{entry.kind}</span></div>
                                                    <h3>{entry.moduleName}</h3>
                                                </div>
                                            </div>

                                            <p className={styles.purpose}>{entry.purpose}</p>
                                            <div className={styles.usedIn}>
                                                <h4>Used for</h4>
                                                <ul>{entry.usagePaths.map(usage => <li key={usage}>{describeUsage(entry, usage)}</li>)}</ul>
                                            </div>
                                        </Link>

                                        <div className={styles.tags} role="group" aria-label={`Tags for ${entry.moduleName}`}>
                                            {entry.tags.map(item => (
                                                <button
                                                    type="button"
                                                    key={item}
                                                    aria-pressed={tag === item}
                                                    className={tag === item ? styles.tagActive : ''}
                                                    onClick={() => setTag(current => current === item ? null : item)}
                                                >
                                                    {item}
                                                </button>
                                            ))}
                                        </div>
                                    </article>
                                ))}
                            </div>
                        ) : (
                            <div className={styles.emptyState}>
                                <span>NO MATCHES / 00</span>
                                <h3>Nothing in this slice.</h3>
                                <p>Try another search term, site, entry type, or tag.</p>
                                <button type="button" onClick={clearFilters}>Reset the catalog</button>
                            </div>
                        )}
                    </div>
                </section>

                <p className={styles.scopeNote}>
                    Inventory covers the React/Next.js source projects discovered across the workspace. Props not explicitly typed in source are marked as inferred in their entry.
                </p>
            </main>
            <Footer left="t3lls / react library" right={`${reactLibrary.length} modules`} />
        </div>
    );
}

import { readFile } from 'fs/promises';
import path from 'path';
import { parse } from 'yaml';
import type { ReactLibraryEntry } from './react-library/types';

export type { ReactLibraryKind, ReactLibraryEntry, ReactLibraryMetadata } from './react-library/types';

const entriesDirectory = path.join(process.cwd(), 'src/data/react-library/entries');

export async function getReactLibrary(): Promise<ReactLibraryEntry[]> {
    const catalog = parse(await readFile(path.join(entriesDirectory, 'catalog.yml'), 'utf8')) as { entries: string[] };
    return Promise.all(catalog.entries.map(async id => {
        const entry = parse(await readFile(path.join(entriesDirectory, `${id}.yml`), 'utf8')) as ReactLibraryEntry;
        if (entry.id !== id) throw new Error(`React library entry ID mismatch: ${id}`);
        return entry;
    }));
}

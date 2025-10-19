export type ReactLibraryKind = 'app' | 'component' | 'page' | 'segment';

export interface ReactLibraryMetadata {
    id: string;
    project: string;
    moduleName: string;
    kind: ReactLibraryKind;
    sourcePath: string;
    purpose: string;
    inputs: string;
    outputs: string;
    sampleData: string;
    usagePaths: string[];
    tags: string[];
}

export interface ReactLibraryEntry extends ReactLibraryMetadata {
    code: string;
}

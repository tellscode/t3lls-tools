import type { ReactLibraryMetadata } from './react-library';

export function describeUsage(entry: ReactLibraryMetadata, usage: string) {
    if (usage.startsWith('Next.js route ')) return `Available on ${usage.replace('Next.js route ', 'route ')}.`;
    if (usage.startsWith('All ')) return usage;

    const parts = usage.split('/');
    const filename = parts[parts.length - 1].replace(/\.(tsx|jsx|ts|js)$/, '');
    if (parts.includes('pages')) {
        if (filename === '_app') return `Global app shell for ${entry.project}.`;
        if (filename === 'index') return `Home / directory screen for ${entry.project}.`;
        return `${entry.project} ${filename.replaceAll('-', ' ')} screen.`;
    }

    const componentIndex = parts.indexOf('components');
    if (componentIndex !== -1) {
        const folder = parts[componentIndex + 1];
        if (folder && folder !== 'multi purpose') {
            const labels: Record<string, string> = {
                CommitCreator: 'commit command builder',
                DateTimePicker: 'date and time selection',
                ReactLibrary: 'React module library',
                SvgCreator: 'SVG tile editor',
                livelist: 'live list state demonstration',
                landing: 'time management landing page',
                'tooth timer': 'tooth timer dashboard',
            };
            return `${labels[folder] || folder.replaceAll(/([a-z])([A-Z])/g, '$1 $2')} interface.`;
        }

        const labels: Record<string, string> = {
            DateTimePicker: 'Date/time selection inside the commit builder.',
            controls: 'Shared checkbox and radio options in tool forms.',
            footer: 'Shared footer on tool pages.',
            header: 'Shared navigation and title bar on tool pages.',
            icons: 'Shared icons across tool interfaces.',
        };
        return labels[filename] || `Shared ${filename.replaceAll('_', ' ')} controls.`;
    }

    return `Used by the ${entry.project} application.`;
}

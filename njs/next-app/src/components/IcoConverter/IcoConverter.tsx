import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import styles from './ico-converter.module.scss';

const availableSizes = [16, 24, 32, 48, 64, 128, 256];
const defaultSizes = [16, 32, 48, 64, 128, 256];
type LoadedImage = { file: File; url: string; image: HTMLImageElement };

function saveBlob(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function canvasPng(image: HTMLImageElement, size: number): Promise<Blob> {
    return new Promise((resolve, reject) => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext('2d');
        if (!context) return reject(new Error('Canvas is unavailable in this browser.'));
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';
        const scale = Math.min(size / image.naturalWidth, size / image.naturalHeight);
        const width = image.naturalWidth * scale;
        const height = image.naturalHeight * scale;
        context.clearRect(0, 0, size, size);
        context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not encode an image size.')), 'image/png');
    });
}

function makeIco(images: Array<{ size: number; blob: Blob }>): Promise<Blob> {
    return Promise.all(images.map(async ({ size, blob }) => ({ size, bytes: new Uint8Array(await blob.arrayBuffer()) }))).then(entries => {
        const headerSize = 6 + entries.length * 16;
        const output = new Uint8Array(headerSize + entries.reduce((sum, entry) => sum + entry.bytes.length, 0));
        const view = new DataView(output.buffer);
        view.setUint16(0, 0, true);
        view.setUint16(2, 1, true);
        view.setUint16(4, entries.length, true);
        let offset = headerSize;
        entries.forEach(({ size, bytes }, index) => {
            const entry = 6 + index * 16;
            output[entry] = size === 256 ? 0 : size;
            output[entry + 1] = size === 256 ? 0 : size;
            view.setUint16(entry + 4, 1, true);
            view.setUint16(entry + 6, 32, true);
            view.setUint32(entry + 8, bytes.length, true);
            view.setUint32(entry + 12, offset, true);
            output.set(bytes, offset);
            offset += bytes.length;
        });
        return new Blob([output], { type: 'image/x-icon' });
    });
}

export default function IcoConverter() {
    const [loaded, setLoaded] = useState<LoadedImage | null>(null);
    const [sizes, setSizes] = useState(defaultSizes);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [dragging, setDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => () => { if (loaded) URL.revokeObjectURL(loaded.url); }, [loaded]);

    function loadFile(file?: File) {
        if (!file) return;
        if (!/\.(png|svg)$/i.test(file.name) && !['image/png', 'image/svg+xml'].includes(file.type)) {
            setMessage('Choose a PNG or SVG image.');
            return;
        }
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
            setLoaded(previous => {
                if (previous) URL.revokeObjectURL(previous.url);
                return { file, url, image };
            });
            setMessage(`${image.naturalWidth} × ${image.naturalHeight}px · ready to convert`);
        };
        image.onerror = () => { URL.revokeObjectURL(url); setMessage('This image could not be opened. Try another PNG or SVG.'); };
        image.src = url;
    }

    function onFileChange(event: ChangeEvent<HTMLInputElement>) { loadFile(event.target.files?.[0]); event.target.value = ''; }
    function onDrop(event: DragEvent<HTMLDivElement>) {
        event.preventDefault(); setDragging(false); loadFile(event.dataTransfer.files[0]);
    }
    function toggleSize(size: number) {
        setSizes(current => current.includes(size) ? current.filter(item => item !== size) : [...current, size].sort((a, b) => a - b));
    }

    async function convert() {
        if (!loaded || !sizes.length || busy) return;
        setBusy(true); setMessage('Building crisp, transparent icon sizes…');
        try {
            const entries = await Promise.all(sizes.map(async size => ({ size, blob: await canvasPng(loaded.image, size) })));
            const ico = await makeIco(entries);
            saveBlob(ico, `${loaded.file.name.replace(/\.[^.]+$/, '') || 'icon'}.ico`);
            setMessage(`ICO downloaded · ${sizes.join(', ')}px · transparency preserved`);
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Could not create the ICO file.');
        } finally { setBusy(false); }
    }

    return <div className={styles.canvas}>
        <main className={styles.page}>
            <Link href="/" className={styles.backLink}>Back to tool index <span aria-hidden="true">/</span></Link>
            <header className={styles.intro}>
                <div><p className={styles.eyebrow}>Private / local / crisp</p><h1>Make an icon<br />for every size.</h1></div>
                <p className={styles.introCopy}>Turn a PNG or SVG into a multi-resolution ICO. Everything happens in your browser; your image never leaves your device.</p>
            </header>
            <div className={styles.workspace}>
                <section className={styles.controls} aria-label="ICO conversion settings">
                    <div className={styles.panelHeading}><span>01 / SOURCE</span><h2>Choose your image</h2></div>
                    <div className={`${styles.dropzone} ${dragging ? styles.dragging : ''}`} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
                        <input ref={inputRef} type="file" accept="image/png,image/svg+xml,.png,.svg" onChange={onFileChange} aria-label="Choose a PNG or SVG image" />
                        {loaded ? <><div className={styles.preview}><img src={loaded.url} alt="Selected icon preview" /></div><strong>{loaded.file.name}</strong><span>{loaded.image.naturalWidth} × {loaded.image.naturalHeight}px</span></> : <><span className={styles.uploadMark}>↥</span><strong>Drop a PNG or SVG here</strong><span>or choose a file from your device</span></>}
                        <button type="button" className={styles.secondaryButton} onClick={() => inputRef.current?.click()}>{loaded ? 'Choose another image' : 'Browse files'}</button>
                    </div>
                    <div className={styles.panelHeading}><span>02 / RESOLUTIONS</span><h2>Pick your icon sizes</h2></div>
                    <p className={styles.help}>Each selected resolution is embedded in one ICO file. Transparent pixels stay transparent.</p>
                    <div className={styles.sizeGrid} role="group" aria-label="Icon resolutions">
                        {availableSizes.map(size => <button key={size} type="button" aria-pressed={sizes.includes(size)} className={sizes.includes(size) ? styles.sizeSelected : ''} onClick={() => toggleSize(size)}><span>{size}</span><small>× {size}</small></button>)}
                    </div>
                    <div className={styles.actionRow}><button type="button" className={styles.primaryButton} disabled={!loaded || !sizes.length || busy} onClick={convert}>{busy ? 'Converting…' : 'Download .ICO'} <span aria-hidden="true">↓</span></button><span className={styles.sizeCount}>{sizes.length} size{sizes.length === 1 ? '' : 's'} selected</span></div>
                    {message && <p className={styles.message} role="status">{message}</p>}
                </section>
                <aside className={styles.previewPanel}>
                    <div className={styles.previewHeader}><span className={styles.liveDot} /><div><span>LOCAL PREVIEW</span><h2>{loaded ? loaded.file.name : 'Your icon, in focus'}</h2></div></div>
                    <div className={styles.previewStage}>
                        {loaded ? <img className={styles.largePreview} src={loaded.url} alt="Preview of the image to convert" /> : <div className={styles.emptyIcon}><span>ICO</span></div>}
                    </div>
                    <div className={styles.previewMeta}><span>PNG + SVG input</span><span>Alpha / transparency supported</span></div>
                    <div className={styles.privacy}><span>↗</span><p><strong>Private by design</strong><br />Your file is read, resized and packaged on this page. No image data is uploaded to a server.</p></div>
                </aside>
            </div>
        </main>
    </div>;
}

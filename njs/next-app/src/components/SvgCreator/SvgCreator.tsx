import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { CSSProperties, ChangeEvent, KeyboardEvent } from 'react';
import ColorPicker from './ColorPicker';
import styles from './svg-creator.module.scss';

type PaletteColor = { id: string; name: string; value: string };
type Shape = { key: string; color: string; path: string };
type Step = 1 | 2 | 3 | 4;

const presets = [3, 5, 7, 8];
const initialPalette: PaletteColor[] = [
    { id: 'grass', name: 'Grass green', value: '#63b94f' },
    { id: 'orange', name: 'Pastel orange', value: '#ffc18a' },
];

const stepLabels = [
    { id: 1 as const, title: 'Grid', detail: 'Set the tile size' },
    { id: 2 as const, title: 'Palette & paint', detail: 'Color each cell' },
    { id: 3 as const, title: 'Camera', detail: 'Set the perspective' },
    { id: 4 as const, title: 'Frame', detail: 'Background & crop' },
];

const aspectRatios = [
    { label: 'Square / 1:1', value: '1:1', width: 240, height: 240 },
    { label: 'Portrait / 4:5', value: '4:5', width: 192, height: 240 },
    { label: 'Landscape / 4:3', value: '4:3', width: 240, height: 180 },
    { label: 'Landscape / 3:2', value: '3:2', width: 240, height: 160 },
    { label: 'Wide / 16:9', value: '16:9', width: 240, height: 135 },
    { label: 'Story / 9:16', value: '9:16', width: 135, height: 240 },
];

const frameAnchors = {
    center: [0.5, 0.5],
    top: [0.5, 0],
    bottom: [0.5, 1],
    left: [0, 0.5],
    right: [1, 0.5],
} as const;

export default function SvgCreator() {
    const [step, setStep] = useState<Step>(1);
    const [size, setSize] = useState(8);
    const [gridPreset, setGridPreset] = useState('8');
    const [customSize, setCustomSize] = useState('8');
    const [cells, setCells] = useState<(string | null)[]>(() => Array(64).fill('grass'));
    const [palette, setPalette] = useState(initialPalette);
    const [selectedColor, setSelectedColor] = useState<string | null>('grass');
    const [newColor, setNewColor] = useState('#557eaa');
    const [perspective, setPerspective] = useState(true);
    const [rotation, setRotation] = useState(-45);
    const [pitch, setPitch] = useState(45);
    const [orbit, setOrbit] = useState(0);
    const [painting, setPainting] = useState(false);
    const [background, setBackground] = useState<string | null>(null);
    const [backgroundColor, setBackgroundColor] = useState('#eee9df');
    const [aspectRatio, setAspectRatio] = useState('1:1');
    const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
    const [framePosition, setFramePosition] = useState<keyof typeof frameAnchors>('center');
    const [zoom, setZoom] = useState(100);
    const [exportMessage, setExportMessage] = useState('');

    useEffect(() => {
        const stopPainting = () => setPainting(false);
        window.addEventListener('pointerup', stopPainting);
        window.addEventListener('pointercancel', stopPainting);
        return () => {
            window.removeEventListener('pointerup', stopPainting);
            window.removeEventListener('pointercancel', stopPainting);
        };
    }, []);

    const colorFor = (id: string | null) => palette.find(color => color.id === id);

    function resizeGrid(nextSize: number) {
        const boundedSize = Math.max(2, Math.min(16, Math.round(nextSize) || 2));
        setCells(previous => Array.from({ length: boundedSize * boundedSize }, (_, index) => {
            const row = Math.floor(index / boundedSize);
            const column = index % boundedSize;
            return row < size && column < size
                ? previous[row * size + column]
                : palette[0].id;
        }));
        setSize(boundedSize);
        setCustomSize(String(boundedSize));
    }

    function paintCell(index: number) {
        setCells(previous => previous.map((cell, cellIndex) => cellIndex === index ? selectedColor : cell));
    }

    function addColor() {
        const normalizedValue = newColor.toLowerCase();
        const duplicate = palette.find(color => color.value.toLowerCase() === normalizedValue);
        if (duplicate) {
            setSelectedColor(duplicate.id);
            return;
        }
        const color = { id: `color-${Date.now()}`, name: `Color ${palette.length + 1}`, value: normalizedValue };
        setPalette(previous => [...previous, color]);
        setSelectedColor(color.id);
    }

    function removeColor(id: string) {
        const replacement = palette.find(color => color.id !== id);
        if (!replacement) return;
        setPalette(previous => previous.filter(color => color.id !== id));
        setCells(previous => previous.map(cell => cell === id ? replacement.id : cell));
        if (selectedColor === id) setSelectedColor(replacement.id);
    }

    function mapPoint(x: number, y: number): [number, number] {
        const dx = x - 0.5;
        const dy = y - 0.5;
        const angle = rotation * Math.PI / 180;
        const rotatedX = Math.cos(angle) * dx - Math.sin(angle) * dy;
        const rotatedY = Math.sin(angle) * dx + Math.cos(angle) * dy;
        if (!perspective) return [120 + 120 * rotatedX, 120 + 120 * rotatedY];

        const pitchRadians = pitch * Math.PI / 180;
        const perspectiveStrength = 0.17 * Math.sin(pitchRadians);
        const orbitShift = Math.tan(orbit * Math.PI / 180) * 0.5;
        const depth = 1 / (1 - perspectiveStrength * rotatedY);
        return [
            120 + 120 * (rotatedX + orbitShift * rotatedY) * depth,
            120 + 120 * rotatedY * depth * Math.cos(pitchRadians),
        ];
    }

    function roundedPath(points: [number, number][]): string {
        const fraction = 0.12;
        const along = (from: number[], to: number[]) => [
            from[0] + (to[0] - from[0]) * fraction,
            from[1] + (to[1] - from[1]) * fraction,
        ];
        const fmt = (point: number[]) => point.map(value => Number(value.toFixed(3))).join(' ');
        const [topLeft, topRight, bottomRight, bottomLeft] = points;
        return [
            `M${fmt(along(topLeft, topRight))}`,
            `L${fmt(along(topRight, topLeft))}`,
            `Q${fmt(topRight)} ${fmt(along(topRight, bottomRight))}`,
            `L${fmt(along(bottomRight, topRight))}`,
            `Q${fmt(bottomRight)} ${fmt(along(bottomRight, bottomLeft))}`,
            `L${fmt(along(bottomLeft, bottomRight))}`,
            `Q${fmt(bottomLeft)} ${fmt(along(bottomLeft, topLeft))}`,
            `L${fmt(along(topLeft, bottomLeft))}`,
            `Q${fmt(topLeft)} ${fmt(along(topLeft, topRight))}Z`,
        ].join(' ');
    }

    const frame = aspectRatios.find(ratio => ratio.value === aspectRatio) || aspectRatios[0];
    const fitScale = fitMode === 'contain'
        ? Math.min(frame.width / 240, frame.height / 240)
        : Math.max(frame.width / 240, frame.height / 240);
    const frameScale = fitScale * zoom / 100;
    const [anchorX, anchorY] = frameAnchors[framePosition];
    const frameOffsetX = (frame.width - 240 * frameScale) * anchorX;
    const frameOffsetY = (frame.height - 240 * frameScale) * anchorY;

    const shapes: Shape[] = [];
    const gap = 0.12;
    for (let row = 0; row < size; row++) {
        for (let column = 0; column < size; column++) {
            const index = row * size + column;
            const color = colorFor(cells[index]);
            if (!color) continue;
            const x0 = (column + (column === 0 ? 0 : gap / 2)) / size;
            const x1 = (column + 1 - (column === size - 1 ? 0 : gap / 2)) / size;
            const y0 = (row + (row === 0 ? 0 : gap / 2)) / size;
            const y1 = (row + 1 - (row === size - 1 ? 0 : gap / 2)) / size;
            const framePoints = [mapPoint(x0, y0), mapPoint(x1, y0), mapPoint(x1, y1), mapPoint(x0, y1)]
                .map(([x, y]) => [x * frameScale + frameOffsetX, y * frameScale + frameOffsetY] as [number, number]);
            shapes.push({
                key: `${row}-${column}`,
                color: color.value,
                path: roundedPath(framePoints),
            });
        }
    }

    const outputWidth = 1200;
    const outputHeight = Math.round(outputWidth * frame.height / frame.width);
    const title = `${size} by ${size} custom tile`;
    const backgroundMarkup = background ? `<rect width="${frame.width}" height="${frame.height}" fill="${background}"/>` : '';
    const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${outputWidth}" height="${outputHeight}" viewBox="0 0 ${frame.width} ${frame.height}" overflow="hidden" role="img" aria-label="${title}"><title>${title}</title>${backgroundMarkup}${shapes.map(shape => `<path fill="${shape.color}" d="${shape.path}"/>`).join('')}</svg>`;
    const paintedCount = cells.filter(Boolean).length;

    function saveBlob(blob: Blob, filename: string) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function downloadSvg() {
        const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
        saveBlob(blob, `tilechen-${size}x${size}.svg`);
        setExportMessage('SVG export ready.');
    }

    function downloadPng() {
        setExportMessage('Preparing PNG...');
        const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
        const svgUrl = URL.createObjectURL(svgBlob);
        const image = new Image();
        image.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = outputWidth;
            canvas.height = outputHeight;
            const context = canvas.getContext('2d');
            if (!context) {
                URL.revokeObjectURL(svgUrl);
                setExportMessage('PNG export is not available in this browser.');
                return;
            }
            context.drawImage(image, 0, 0, outputWidth, outputHeight);
            canvas.toBlob(blob => {
                URL.revokeObjectURL(svgUrl);
                if (!blob) {
                    setExportMessage('PNG export could not be created.');
                    return;
                }
                saveBlob(blob, `tilechen-${size}x${size}.png`);
                setExportMessage(`PNG ready at ${outputWidth} x ${outputHeight}px.`);
            }, 'image/png');
        };
        image.onerror = () => {
            URL.revokeObjectURL(svgUrl);
            setExportMessage('PNG export could not render this design.');
        };
        image.src = svgUrl;
    }

    return (
        <div className={styles.canvas}>
            <main className={styles.page}>
                <Link href="/" className={styles.backLink}>Back to tool index <span aria-hidden="true">/</span></Link>
                <header className={styles.intro}>
                    <div>
                        <p className={styles.eyebrow}>Build / paint / project</p>
                        <h1>Make a tile<br />of your own.</h1>
                    </div>
                    <p className={styles.introCopy}>Set the grid, paint cell by cell, then frame your design. The live SVG preview follows every change.</p>
                </header>

                <div className={styles.workspace}>
                    <section className={styles.wizard} aria-label="SVG creator steps">
                        <nav className={styles.stepper} aria-label="Creation steps">
                            {stepLabels.map(item => (
                                <button
                                    key={item.id}
                                    type="button"
                                    className={`${styles.stepTab} ${step === item.id ? styles.stepTabActive : ''} ${step > item.id ? styles.stepTabDone : ''}`}
                                    aria-current={step === item.id ? 'step' : undefined}
                                    onClick={() => setStep(item.id)}
                                >
                                    <span className={styles.stepIndex}>0{item.id}</span>
                                    <span className={styles.stepTabText}><strong>{item.title}</strong><small>{item.detail}</small></span>
                                </button>
                            ))}
                        </nav>

                        {step === 1 && (
                            <section className={styles.stepPanel} aria-labelledby="grid-step-title">
                                <div className={styles.panelHeading}><span className={styles.stepNumber}>STEP 01</span><h2 id="grid-step-title">Choose a grid</h2></div>
                                <p className={styles.stepHelp}>Pick a familiar size or set a custom square grid.</p>
                                <label className={styles.fieldLabel} htmlFor="grid-size">Tiles per side</label>
                                <div className={styles.sizeControls}>
                                    <select id="grid-size" value={gridPreset} onChange={event => {
                                        setGridPreset(event.target.value);
                                        if (event.target.value !== 'custom') resizeGrid(Number(event.target.value));
                                    }}>
                                        {presets.map(preset => <option key={preset} value={preset}>{preset} x {preset}</option>)}
                                        <option value="custom">Custom size</option>
                                    </select>
                                    <input
                                        aria-label="Custom grid size"
                                        type="number"
                                        min="2"
                                        max="16"
                                        value={customSize}
                                        onChange={(event: ChangeEvent<HTMLInputElement>) => {
                                            setGridPreset('custom');
                                            setCustomSize(event.target.value);
                                        }}
                                        onBlur={() => resizeGrid(Number(customSize))}
                                        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') resizeGrid(Number(customSize)); }}
                                    />
                                </div>
                                <p className={styles.helperNote}>Choose between 2 and 16 cells per side. Resizing preserves the overlapping cells.</p>
                                <button className={styles.primaryButton} type="button" onClick={() => setStep(2)}>Continue to palette <span aria-hidden="true">-&gt;</span></button>
                            </section>
                        )}

                        {step === 2 && (
                            <section className={styles.stepPanel} aria-labelledby="paint-step-title">
                                <div className={styles.panelHeading}><span className={styles.stepNumber}>STEP 02</span><h2 id="paint-step-title">Build a palette & paint</h2></div>
                                <p className={styles.stepHelp}>Select a color, then click or drag across the grid. Erase cells to make them transparent.</p>
                                <div className={styles.paletteRow} aria-label="Color palette">
                                    {palette.map(color => (
                                        <div className={styles.swatchWrap} key={color.id}>
                                            <button type="button" className={`${styles.swatch} ${selectedColor === color.id ? styles.swatchSelected : ''}`} aria-pressed={selectedColor === color.id} aria-label={`${color.name}, ${color.value}`} onClick={() => setSelectedColor(color.id)}>
                                                <span className={styles.swatchDot} style={{ backgroundColor: color.value }} />
                                                <span>{color.name}</span>
                                            </button>
                                            {palette.length > 1 && <button type="button" className={styles.removeColor} aria-label={`Remove ${color.name}`} onClick={() => removeColor(color.id)}>x</button>}
                                        </div>
                                    ))}
                                </div>
                                <div className={styles.paletteAdd}>
                                    <span className={styles.fieldLabel}>New swatch</span>
                                    <ColorPicker id="new-color" label="New swatch" value={newColor} onChange={setNewColor} />
                                    <button className={styles.secondaryButton} type="button" onClick={addColor}>Add color</button>
                                </div>
                                <div className={styles.paintToolbar}>
                                    <span className={styles.activeTool}><i style={{ backgroundColor: colorFor(selectedColor)?.value || 'transparent' }} />{colorFor(selectedColor)?.name || 'Transparent'}</span>
                                    <div className={styles.paintActions}>
                                        <button type="button" className={`${styles.textButton} ${selectedColor === null ? styles.textButtonActive : ''}`} aria-pressed={selectedColor === null} onClick={() => setSelectedColor(null)}>Eraser</button>
                                        <button type="button" className={styles.textButton} onClick={() => setCells(Array(size * size).fill(null))}>Clear</button>
                                    </div>
                                </div>
                                <div
                                    className={styles.tileGrid}
                                    style={{ '--grid-size': size } as CSSProperties}
                                    role="grid"
                                    aria-label={`Paintable ${size} by ${size} tile grid`}
                                    onPointerDown={() => setPainting(true)}
                                >
                                    {cells.map((cell, index) => {
                                        const color = colorFor(cell);
                                        const row = Math.floor(index / size) + 1;
                                        const column = index % size + 1;
                                        return (
                                            <button
                                                key={index}
                                                type="button"
                                                role="gridcell"
                                                className={styles.gridCell}
                                                style={{ backgroundColor: color?.value || 'transparent' }}
                                                aria-label={`Row ${row}, column ${column}, ${color?.name || 'transparent'}`}
                                                onClick={() => paintCell(index)}
                                                onPointerEnter={event => { if (painting && event.buttons & 1) paintCell(index); }}
                                            />
                                        );
                                    })}
                                </div>
                                <div className={styles.stepActions}>
                                    <button className={styles.secondaryButton} type="button" onClick={() => setStep(1)}>Back</button>
                                    <button className={styles.primaryButton} type="button" onClick={() => setStep(3)}>Continue to camera <span aria-hidden="true">-&gt;</span></button>
                                </div>
                            </section>
                        )}

                        {step === 3 && (
                            <section className={styles.stepPanel} aria-labelledby="camera-step-title">
                                <div className={styles.panelHeading}><span className={styles.stepNumber}>STEP 03</span><h2 id="camera-step-title">Set the camera</h2></div>
                                <p className={styles.stepHelp}>Rotate the tile, adjust the viewing pitch, and set a slight side angle.</p>
                                <div className={styles.modeSwitch} role="group" aria-label="Projection mode">
                                    <button type="button" aria-pressed={!perspective} className={!perspective ? styles.modeActive : ''} onClick={() => setPerspective(false)}>Flat</button>
                                    <button type="button" aria-pressed={perspective} className={perspective ? styles.modeActive : ''} onClick={() => setPerspective(true)}>Perspective</button>
                                </div>
                                <div className={styles.cameraControls}>
                                    <RangeControl label="Rotation" value={rotation} min={-180} max={180} leftLabel="-180" rightLabel="180" suffix="deg" onChange={setRotation} />
                                    <RangeControl label="Pitch" value={pitch} min={0} max={80} leftLabel="Top down" rightLabel="Low angle" suffix="deg" disabled={!perspective} onChange={setPitch} />
                                    <RangeControl label="View from left / right" value={orbit} min={-20} max={20} leftLabel="Left" rightLabel="Right" suffix="deg" disabled={!perspective} onChange={setOrbit} />
                                </div>
                                <div className={styles.stepActions}>
                                    <button className={styles.secondaryButton} type="button" onClick={() => setStep(2)}>Back to painting</button>
                                    <button className={styles.primaryButton} type="button" onClick={() => setStep(4)}>Continue to framing <span aria-hidden="true">-&gt;</span></button>
                                </div>
                            </section>
                        )}

                        {step === 4 && (
                            <section className={styles.stepPanel} aria-labelledby="frame-step-title">
                                <div className={styles.panelHeading}><span className={styles.stepNumber}>STEP 04</span><h2 id="frame-step-title">Background & framing</h2></div>
                                <p className={styles.stepHelp}>Choose a canvas shape, then position and scale the tile inside it.</p>
                                <div className={styles.backgroundHeader}><span className={styles.fieldLabel}>Background</span><span className={styles.fieldHint}>{background ? 'Solid color' : 'Transparent'}</span></div>
                                <div className={styles.backgroundControls}>
                                    <div className={styles.backgroundMode} role="group" aria-label="Background mode">
                                        <button type="button" aria-pressed={!background} className={!background ? styles.modeActive : ''} onClick={() => setBackground(null)}>Transparent</button>
                                        <button type="button" aria-pressed={Boolean(background)} className={background ? styles.modeActive : ''} onClick={() => setBackground(backgroundColor)}>Color</button>
                                    </div>
                                    <ColorPicker
                                        id="background-color"
                                        label="Background"
                                        value={backgroundColor}
                                        disabled={!background}
                                        onChange={color => {
                                            setBackgroundColor(color);
                                            setBackground(color);
                                        }}
                                    />
                                </div>

                                <div className={styles.frameFields}>
                                    <label className={styles.formField}>
                                        <span className={styles.fieldLabel}>Aspect ratio</span>
                                        <select value={aspectRatio} onChange={event => setAspectRatio(event.target.value)}>
                                            {aspectRatios.map(ratio => <option key={ratio.value} value={ratio.value}>{ratio.label}</option>)}
                                        </select>
                                    </label>
                                    <label className={styles.formField}>
                                        <span className={styles.fieldLabel}>Fit</span>
                                        <select value={fitMode} onChange={event => setFitMode(event.target.value as 'contain' | 'cover')}>
                                            <option value="contain">Contain / show all</option>
                                            <option value="cover">Cover / crop edges</option>
                                        </select>
                                    </label>
                                    <label className={styles.formField}>
                                        <span className={styles.fieldLabel}>Position</span>
                                        <select value={framePosition} onChange={event => setFramePosition(event.target.value as keyof typeof frameAnchors)}>
                                            <option value="center">Center</option>
                                            <option value="top">Top</option>
                                            <option value="bottom">Bottom</option>
                                            <option value="left">Left</option>
                                            <option value="right">Right</option>
                                        </select>
                                    </label>
                                </div>

                                <div className={styles.zoomControl}>
                                    <div className={styles.rangeHead}><label htmlFor="frame-zoom">Zoom</label><output>{zoom}%</output></div>
                                    <input id="frame-zoom" type="range" min="70" max="180" step="1" value={zoom} onChange={event => setZoom(Number(event.target.value))} />
                                    <div className={styles.rangeScale}><span>Fit</span><span>Fill</span><span>Zoom</span></div>
                                </div>
                                <div className={styles.exportActions}>
                                    <button className={styles.secondaryButton} type="button" onClick={() => setStep(3)}>Back to camera</button>
                                    <button className={styles.secondaryButton} type="button" onClick={downloadSvg}>Download SVG</button>
                                    <button className={styles.primaryButton} type="button" onClick={downloadPng}>Download PNG</button>
                                </div>
                                {exportMessage && <p className={styles.exportMessage} role="status">{exportMessage}</p>}
                            </section>
                        )}
                    </section>

                    <aside className={styles.previewPanel} aria-labelledby="preview-title">
                        <div className={styles.previewHeader}>
                            <div className={styles.previewHeading}><span className={styles.liveDot} /><div><span className={styles.previewKicker}>UPDATES AS YOU WORK</span><h2 id="preview-title">Live SVG</h2></div></div>
                            <span className={styles.previewTag}>{frame.value} / {perspective ? 'PERSPECTIVE' : 'FLAT'}</span>
                        </div>
                        <div className={styles.previewStage}>
                            <div className={styles.previewMount} style={{ aspectRatio: `${frame.width} / ${frame.height}`, width: `min(100%, ${Math.min(470, 470 * frame.width / frame.height)}px)` }}>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${frame.width} ${frame.height}`} role="img" aria-label={`${size} by ${size} custom tile`}>
                                    <title>{`${size} by ${size} custom tile`}</title>
                                    {background && <rect width={frame.width} height={frame.height} fill={background} />}
                                    {shapes.map(shape => <path key={shape.key} fill={shape.color} d={shape.path} />)}
                                </svg>
                            </div>
                        </div>
                        <div className={styles.previewMeta}><span>{size} x {size} / {paintedCount} painted</span><span>{frame.value} / {fitMode} / {framePosition}</span></div>
                        <details className={styles.sourceDetails}><summary>View generated SVG markup</summary><pre>{svgMarkup.replaceAll('><', '>\n<')}</pre></details>
                    </aside>
                </div>
            </main>
        </div>
    );
}

type RangeControlProps = {
    label: string;
    value: number;
    min: number;
    max: number;
    leftLabel: string;
    rightLabel: string;
    suffix: string;
    disabled?: boolean;
    onChange: (value: number) => void;
};

function RangeControl({ label, value, min, max, leftLabel, rightLabel, suffix, disabled = false, onChange }: RangeControlProps) {
    const id = `camera-${label.toLowerCase().replaceAll(/[^a-z]+/g, '-')}`;
    return (
        <div className={`${styles.rangeControl} ${disabled ? styles.rangeDisabled : ''}`}>
            <div className={styles.rangeHead}><label htmlFor={id}>{label}</label><output>{value} {suffix}</output></div>
            <input id={id} type="range" min={min} max={max} value={value} disabled={disabled} onChange={event => onChange(Number(event.target.value))} />
            <div className={styles.rangeScale}><span>{leftLabel}</span><span>{rightLabel}</span></div>
        </div>
    );
}

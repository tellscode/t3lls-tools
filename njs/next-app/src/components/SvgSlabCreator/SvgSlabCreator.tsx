import Link from 'next/link';
import { useState } from 'react';
import ColorPicker from '../SvgCreator/ColorPicker';
import styles from './svg-slab-creator.module.scss';

type Face = { key: string; path: string; opacity: number; fill: string; isRear: boolean };

const canvasSize = 320;
const viewBox = `0 0 ${canvasSize} ${canvasSize}`;
const countOptions = Array.from({ length: 15 }, (_, index) => index + 1);

function tintColor(hex: string, amount: number, towardWhite: boolean): string {
    const channels = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
    const target = towardWhite ? 255 : 0;
    return `#${channels.map(channel => Math.round(channel + (target - channel) * amount).toString(16).padStart(2, '0')).join('')}`;
}

export default function SvgSlabCreator() {
    const [slabCount, setSlabCount] = useState(8);
    const [backOpacityFloor, setBackOpacityFloor] = useState(5);
    const [background, setBackground] = useState('#0d1116');
    const [backgroundEnabled, setBackgroundEnabled] = useState(true);
    const [baseColor, setBaseColor] = useState('#ff4300');
    const [frontOpacityReduction, setFrontOpacityReduction] = useState(85);
    const [sideBrightnessShift, setSideBrightnessShift] = useState(10);
    const [leftLighter, setLeftLighter] = useState(false);
    const [logoPadding, setLogoPadding] = useState(13);
    const [downloadMessage, setDownloadMessage] = useState('');

    // Isometric cuboid coordinates. Horizontal layers are distributed along
    // its height; only the side-facing outlines are drawn.
    const center = canvasSize / 2;
    const logoScale = canvasSize * (1 - logoPadding * 2 / 100) / 206;
    const scalePoint = (x: number, y: number) => [center + (x - center) * logoScale, center + (y - center) * logoScale];
    const topBack = scalePoint(160, 57);
    const topRight = scalePoint(250, 104);
    const topFront = scalePoint(160, 151);
    const topLeft = scalePoint(70, 104);
    const height = 112 * logoScale;
    const unitHeight = height / (slabCount * 2 - 1);
    const faces: Face[] = [];
    const sideEdges = [
        { key: 'back-left', from: topBack, to: topLeft },
        { key: 'back-right', from: topRight, to: topBack },
        { key: 'front-left', from: topLeft, to: topFront },
        { key: 'front-right', from: topFront, to: topRight },
    ];
    // Draw lower slabs first so the highest slab is in the foreground.
    for (let slab = slabCount - 1; slab >= 0; slab--) {
        const topOffset = slab * 2 * unitHeight;
        const bottomOffset = topOffset + unitHeight;
        const rearOpacity = slabCount === 1
            ? 1
            : (100 - (100 - backOpacityFloor) * slab / (slabCount - 1)) / 100;
        const layerFade = slabCount === 1 ? 0 : frontOpacityReduction / 100 * slab / (slabCount - 1);
        // The rear faces are drawn first, followed by the front faces. Every
        // outward vertical face is filled; top and bottom surfaces are omitted.
        sideEdges.forEach(edge => {
            const points = [
                [edge.from[0], edge.from[1] + topOffset],
                [edge.to[0], edge.to[1] + topOffset],
                [edge.to[0], edge.to[1] + bottomOffset],
                [edge.from[0], edge.from[1] + bottomOffset],
            ];
            faces.push({
                key: `slab-${slab}-${edge.key}`,
                path: `M${points.map(point => point.join(' ')).join('L')}Z`,
                opacity: edge.key.startsWith('back-') ? rearOpacity : 1 - layerFade,
                fill: tintColor(baseColor, sideBrightnessShift / 100, (edge.key === 'front-left' || edge.key === 'back-right') === leftLighter),
                isRear: edge.key.startsWith('back-'),
            });
        });
    }

    const frontFaces = faces.filter(face => !face.isRear);
    const backFaces = faces.filter(face => face.isRear);
    const frontOcclusionMask = `<mask id="front-occlusion" maskUnits="userSpaceOnUse" x="0" y="0" width="${canvasSize}" height="${canvasSize}" style="mask-type:luminance"><rect width="${canvasSize}" height="${canvasSize}" fill="white"/>${frontFaces.map(face => `<path d="${face.path}" fill="black"/>`).join('')}</mask>`;
    const backMarkup = backFaces.map(face => `<path d="${face.path}" fill="${face.fill}" opacity="${face.opacity}"/>`).join('');
    const frontMarkup = frontFaces.map(face => `<path d="${face.path}" fill="${face.fill}" opacity="${face.opacity}"/>`).join('');
    const backgroundMarkup = backgroundEnabled ? `<rect width="${canvasSize}" height="${canvasSize}" fill="${background}"/>` : '';
    const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="Isometric block divided into ${slabCount} slabs"><title>${slabCount} isometric slab${slabCount === 1 ? '' : 's'}</title><defs>${frontOcclusionMask}</defs>${backgroundMarkup}<g mask="url(#front-occlusion)">${backMarkup}</g>${frontMarkup}</svg>`;

    function saveBlob(blob: Blob, filename: string) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function downloadSvg() {
        const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
        saveBlob(blob, `isometric-block-${slabCount}-slab${slabCount === 1 ? '' : 's'}.svg`);
        setDownloadMessage('SVG export ready.');
    }

    function downloadPng() {
        setDownloadMessage('Preparing 1080 × 1080 PNG...');
        const svgBlob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
        const svgUrl = URL.createObjectURL(svgBlob);
        const image = new Image();
        image.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 1080;
            canvas.height = 1080;
            const context = canvas.getContext('2d');
            if (!context) {
                URL.revokeObjectURL(svgUrl);
                setDownloadMessage('PNG export is not available in this browser.');
                return;
            }
            context.drawImage(image, 0, 0, 1080, 1080);
            canvas.toBlob(blob => {
                URL.revokeObjectURL(svgUrl);
                if (!blob) {
                    setDownloadMessage('PNG export could not be created.');
                    return;
                }
                saveBlob(blob, `isometric-block-${slabCount}-slabs-1080.png`);
                setDownloadMessage('1080 × 1080 PNG export ready.');
            }, 'image/png');
        };
        image.onerror = () => {
            URL.revokeObjectURL(svgUrl);
            setDownloadMessage('PNG export could not render this design.');
        };
        image.src = svgUrl;
    }

    return (
        <div className={styles.canvas}>
            <main className={styles.page}>
                <Link href="/" className={styles.backLink}>Back to tool index <span aria-hidden="true">/</span></Link>
                <header className={styles.intro}>
                    <div>
                        <p className={styles.eyebrow}>Slice / space / export</p>
                        <h1>Build a block<br />in layers.</h1>
                    </div>
                    <p className={styles.introCopy}>Choose how many slabs make up the block. Equal gaps are added automatically, and the live SVG updates as you work.</p>
                </header>

                <div className={styles.workspace}>
                    <section className={styles.controls} aria-labelledby="slab-count-title">
                        <span className={styles.kicker}>BLOCK SETUP</span>
                        <h2 id="slab-count-title">How many slabs?</h2>
                        <p>Horizontal layers use a top-to-bottom color fade. Rear faces fade with depth, while each layer and gap stays equal in height.</p>
                        <label htmlFor="slab-count">Slabs in block</label>
                        <select id="slab-count" value={slabCount} onChange={event => { setSlabCount(Number(event.target.value)); setDownloadMessage(''); }}>
                            {countOptions.map(count => <option key={count} value={count}>{count} slab{count === 1 ? '' : 's'}</option>)}
                        </select>
                        <div className={styles.stat}><span>Equal gaps</span><strong>{slabCount - 1}</strong></div>
                        <label className={styles.colorLabel} htmlFor="slab-color">Starting slab color</label>
                        <div className={styles.colorControl}><ColorPicker id="slab-color" label="Starting slab color" value={baseColor} onChange={setBaseColor} /><output>{baseColor}</output></div>
                        <div className={styles.rangeControl}>
                            <div className={styles.rangeHeading}><label htmlFor="front-fade">Front opacity reduction</label><output htmlFor="front-fade">{frontOpacityReduction}%</output></div>
                            <input id="front-fade" type="range" min="0" max="100" step="1" value={frontOpacityReduction} onChange={event => setFrontOpacityReduction(Number(event.target.value))} />
                            <div className={styles.rangeScale}><span>No fade</span><span>Fully transparent</span></div>
                        </div>
                        <label className={styles.sideSwitch}>
                            <input type="checkbox" checked={leftLighter} onChange={event => setLeftLighter(event.target.checked)} />
                            <span>Left side lighter than right</span>
                        </label>
                        <div className={styles.rangeControl}>
                            <div className={styles.rangeHeading}><label htmlFor="side-brightness">Side brightness shift</label><output htmlFor="side-brightness">{sideBrightnessShift}%</output></div>
                            <input id="side-brightness" type="range" min="0" max="50" step="1" value={sideBrightnessShift} onChange={event => setSideBrightnessShift(Number(event.target.value))} />
                            <div className={styles.rangeScale}><span>Same color</span><span>Strong contrast</span></div>
                        </div>
                        <div className={styles.rangeControl}>
                            <div className={styles.rangeHeading}><label htmlFor="logo-padding">Logo padding</label><output htmlFor="logo-padding">{logoPadding}%</output></div>
                            <input id="logo-padding" type="range" min="0" max="40" step="1" value={logoPadding} onChange={event => setLogoPadding(Number(event.target.value))} />
                            <div className={styles.rangeScale}><span>0%</span><span>40%</span></div>
                        </div>
                        <div className={styles.rangeControl}>
                            <div className={styles.rangeHeading}><label htmlFor="back-opacity">Opacity at deepest layer</label><output htmlFor="back-opacity">{backOpacityFloor}%</output></div>
                            <input id="back-opacity" type="range" min="0" max="100" step="1" value={backOpacityFloor} onChange={event => setBackOpacityFloor(Number(event.target.value))} />
                            <div className={styles.rangeScale}><span>0%</span><span>100%</span></div>
                            <p>Top layer stays at 100%; opacity fades evenly to this value at the bottom.</p>
                        </div>
                        <label className={styles.colorLabel} htmlFor="background-color">Background color</label>
                        <div className={styles.backgroundControl}>
                            {backgroundEnabled ? <>
                                <div className={styles.colorControl}><ColorPicker id="background-color" label="Background color" value={background} onChange={setBackground} /><output>{background}</output></div>
                                <button className={styles.removeBackground} type="button" aria-label="Remove background" title="Remove background" onClick={() => setBackgroundEnabled(false)}>×</button>
                            </> : <button className={styles.restoreBackground} type="button" onClick={() => setBackgroundEnabled(true)}>+ Add background</button>}
                        </div>
                        <div className={styles.note}>45° isometric view · side faces only</div>
                        <button className={styles.downloadButton} type="button" onClick={downloadSvg}>Download SVG <span aria-hidden="true">↗</span></button>
                        <button className={styles.downloadPngButton} type="button" onClick={downloadPng}>Download PNG · 1080 × 1080</button>
                        {downloadMessage && <p className={styles.status} role="status">{downloadMessage}</p>}
                    </section>

                    <section className={styles.previewPanel} aria-labelledby="preview-title">
                        <div className={styles.previewHeader}><div><span className={styles.liveDot} /><span className={styles.kicker}>LIVE PREVIEW</span><h2 id="preview-title">{slabCount} slab{slabCount === 1 ? '' : 's'} / {slabCount - 1} gap{slabCount === 1 ? '' : 's'}</h2></div><span className={styles.previewTag}>SVG</span></div>
                        <div className={styles.stage}>
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox={viewBox} role="img" aria-label={`Isometric block with ${slabCount} slabs`}>
                                <title>{`${slabCount} isometric slab${slabCount === 1 ? '' : 's'}`}</title>
                                <defs>
                                    <mask id="front-occlusion" maskUnits="userSpaceOnUse" x="0" y="0" width={canvasSize} height={canvasSize} style={{ maskType: 'luminance' }}>
                                        <rect width={canvasSize} height={canvasSize} fill="white" />
                                        {frontFaces.map(face => <path key={`mask-${face.key}`} d={face.path} fill="black" />)}
                                    </mask>
                                </defs>
                                {backgroundEnabled && <rect width={canvasSize} height={canvasSize} fill={background} />}
                                <g mask="url(#front-occlusion)">
                                    {backFaces.map(face => <path key={face.key} d={face.path} fill={face.fill} opacity={face.opacity} />)}
                                </g>
                                {frontFaces.map(face => <path key={face.key} d={face.path} fill={face.fill} opacity={face.opacity} />)}
                            </svg>
                        </div>
                        <div className={styles.previewMeta}><span>Horizontal layers</span><span>Layer height = gap height</span></div>
                        <details className={styles.source}><summary>View generated SVG markup</summary><pre>{markup.replaceAll('><', '>\n<')}</pre></details>
                    </section>
                </div>
            </main>
        </div>
    );
}

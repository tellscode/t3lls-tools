import Head from 'next/head'
import { useState } from 'react';
import customStyles from './certificate.module.scss';

import Header from '../components/multi purpose/header'
import Footer from '../components/multi purpose/footer'
import FileSelect from '../components/certificate creator/fileselect'
import Icon from '../components/multi purpose/icons'

const elements = [
    ['recipient_name', 'Recipient name', 'text'],
    ['issue_date', 'Issue date', 'date'],
    ['issuer', 'Issuer', 'text'],
];

export default function CertificateCreator() {
    const [certificateTitle, setCertificateTitle] = useState('Certificate of completion');

    return (
        <div className={customStyles.page}>
            <Head>
                <title>t3lls | Certificate Creator</title>
                <link rel="icon" href="https://t3lls.com/data/media/t3.ico" />
            </Head>

            <Header title="Certificate Creator" />
            <main className={customStyles.body}>
                <div className={customStyles.topGrid}>
                    <section className={`${customStyles.panel} ${customStyles.configPanel}`}>
                        <div className={customStyles.panelHeader}><div><span className={customStyles.eyebrow}>01 / SOURCE</span><h2>Config file</h2></div><Icon name="upload" size={18} /></div>
                        <FileSelect />
                    </section>
                    <section className={`${customStyles.panel} ${customStyles.elementsPanel}`}>
                        <div className={customStyles.panelHeader}><div><span className={customStyles.eyebrow}>02 / SCHEMA</span><h2>Elements in config</h2></div><span className={customStyles.count}>03 fields</span></div>
                        <div className={customStyles.elementList}>
                            {elements.map(([key, label, type], index) => (
                                <div className={customStyles.elementRow} key={key}>
                                    <span className={customStyles.elementIndex}>0{index + 1}</span>
                                    <span className={customStyles.elementName}><strong>{label}</strong><span>{key}</span></span>
                                    <span className={customStyles.elementType}>{type}</span>
                                </div>
                            ))}
                        </div>
                        <button type="button" className={customStyles.smallAction}><Icon name="spark" size={14} /> add element</button>
                    </section>
                </div>
                <div className={customStyles.workGrid}>
                    <section className={`${customStyles.panel} ${customStyles.builderPanel}`}>
                        <div className={customStyles.panelHeader}><div><span className={customStyles.eyebrow}>03 / COMPOSE</span><h2>Certificate builder</h2></div><span className={customStyles.draft}>draft</span></div>
                        <label className={customStyles.field}><span>Document title</span><input value={certificateTitle} onChange={event => setCertificateTitle(event.target.value)} /></label>
                        <div className={customStyles.fieldGrid}>
                            <label className={customStyles.field}><span>Accent</span><select defaultValue="amber"><option value="amber">Amber signal</option><option value="mint">Mint signal</option><option value="blue">Blue signal</option></select></label>
                            <label className={customStyles.field}><span>Paper</span><select defaultValue="a4"><option value="a4">A4 / portrait</option><option value="letter">Letter / portrait</option></select></label>
                        </div>
                        <div className={customStyles.builderNote}><Icon name="info" size={16} /><span>Choose a config file to populate dynamic fields. This draft preview stays live as you compose.</span></div>
                        <button type="button" className={customStyles.primaryAction}><Icon name="certificate" size={16} /> export certificate</button>
                    </section>
                    <section className={`${customStyles.panel} ${customStyles.previewPanel}`}>
                        <div className={customStyles.panelHeader}><div><span className={customStyles.eyebrow}>04 / OUTPUT</span><h2>Preview</h2></div><span className={customStyles.previewStatus}>live draft</span></div>
                        <article className={customStyles.certificatePreview}>
                            <span className={customStyles.previewMark}><Icon name="certificate" size={25} /></span>
                            <span className={customStyles.previewEyebrow}>T3LLS CERTIFICATE</span>
                            <h3>{certificateTitle}</h3>
                            <p>This document is prepared for</p>
                            <strong>Recipient name</strong>
                            <span className={customStyles.previewLine} />
                            <small>Issued 19 September 2026 · t3lls tools</small>
                        </article>
                    </section>
                </div>
            </main>

            <Footer left="t3lls / certificate studio" right="draft mode" />
        </div>
    )
}
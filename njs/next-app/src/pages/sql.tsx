import Head from 'next/head'
import { useMemo, useState } from 'react';
import customStyles from '../components/sql query creator/sql.module.scss';

import Header from '../components/multi purpose/header'
import Footer from '../components/multi purpose/footer'
import { CheckboxControl, RadioControl } from '../components/multi purpose/controls';
import Icon from '../components/multi purpose/icons';

const fields = [
    { id: 'id', label: 'id', type: 'integer' },
    { id: 'name', label: 'name', type: 'varchar' },
    { id: 'status', label: 'status', type: 'enum' },
    { id: 'created_at', label: 'created_at', type: 'timestamp' },
];

export default function SqlCreator() {
    const [table, setTable] = useState('projects');
    const [operation, setOperation] = useState<'select' | 'count'>('select');
    const [selectedFields, setSelectedFields] = useState(fields.map(field => field.id));
    const [filter, setFilter] = useState('status = \'active\'');
    const [copied, setCopied] = useState(false);

    const query = useMemo(() => {
        const selection = operation === 'count' ? 'COUNT(*)' : selectedFields.length ? selectedFields.join(', ') : '*';
        return `SELECT ${selection}\nFROM ${table}${filter.trim() ? `\nWHERE ${filter.trim()}` : ''}\nORDER BY created_at DESC;`;
    }, [filter, operation, selectedFields, table]);

    const copyQuery = async () => {
        await navigator.clipboard.writeText(query);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
    };

    return (
        <div className={customStyles.page}>
            <Head>
                <title>t3lls SQL Query Creator</title>
                <link rel="icon" href="https://t3lls.com/data/media/t3.ico" />
            </Head>

            <Header title="SQL Query Creator" />
            <main className={customStyles.body}>
                <section className={customStyles.builderPanel}>
                    <div className={customStyles.panelHeader}><div><span className={customStyles.eyebrow}>01 / BUILDER</span><h2>Shape a query</h2></div><span className={customStyles.status}><span /> live</span></div>
                    <div className={customStyles.builderGrid}>
                        <label className={customStyles.field}><span>Table</span><select value={table} onChange={event => setTable(event.target.value)}><option>projects</option><option>contributors</option><option>releases</option></select></label>
                        <div className={customStyles.field}><span>Operation</span><div className={customStyles.operationOptions}><RadioControl id="select-operation" name="operation" label="Select rows" checked={operation === 'select'} onChange={() => setOperation('select')} /><RadioControl id="count-operation" name="operation" label="Count rows" checked={operation === 'count'} onChange={() => setOperation('count')} /></div></div>
                    </div>
                    <div className={customStyles.field}><span>Fields</span><div className={customStyles.fieldList}>{fields.map(field => <CheckboxControl key={field.id} id={`field-${field.id}`} label={field.label} description={field.type} checked={selectedFields.includes(field.id)} disabled={operation === 'count'} onChange={checked => setSelectedFields(previous => checked ? [...previous, field.id] : previous.filter(item => item !== field.id))} />)}</div></div>
                    <label className={customStyles.field}><span>Filter / where clause</span><div className={customStyles.filterInput}><span>WHERE</span><input value={filter} onChange={event => setFilter(event.target.value)} placeholder="status = 'active'" /></div></label>
                </section>
                <section className={customStyles.outputPanel}>
                    <div className={customStyles.panelHeader}><div><span className={customStyles.eyebrow}>02 / OUTPUT</span><h2>Generated SQL</h2></div><button type="button" className={customStyles.copyButton} onClick={copyQuery}><Icon name="copy" size={15} /> {copied ? 'copied' : 'copy query'}</button></div>
                    <pre className={customStyles.query}><code><span className={customStyles.keyword}>SELECT</span>{` ${operation === 'count' ? 'COUNT(*)' : selectedFields.length ? selectedFields.join(', ') : '*'}`}{'\n'}<span className={customStyles.keyword}>FROM</span>{` ${table}`}{filter.trim() && <>{'\n'}<span className={customStyles.keyword}>WHERE</span>{` ${filter.trim()}`}</>}{'\n'}<span className={customStyles.keyword}>ORDER BY</span>{' created_at '}<span className={customStyles.keyword}>DESC</span>;</code></pre>
                    <div className={customStyles.previewHeader}><span className={customStyles.eyebrow}>03 / SAMPLE ROWS</span><span>preview / 4 columns</span></div>
                    <div className={customStyles.resultTable}><div className={customStyles.tableRow + ' ' + customStyles.tableHead}>{selectedFields.slice(0, 4).map(field => <span key={field}>{field}</span>)}</div>{['northstar', 'paper crane', 'lumen'].map((name, index) => <div className={customStyles.tableRow} key={name}><span>{index + 1}</span><span>{name}</span><span className={customStyles.activeValue}>active</span><span>2026-09-{18 - index}</span></div>)}</div>
                </section>
            </main>
            <Footer left="t3lls / query studio" right="read-only preview" />
        </div>
    )
}
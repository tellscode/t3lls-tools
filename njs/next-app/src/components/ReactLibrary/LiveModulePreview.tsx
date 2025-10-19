import { useState } from 'react';
import type { ReactLibraryMetadata } from '../../data/react-library';
import ColorPicker from '../SvgCreator/ColorPicker';
import CommitCreator from '../CommitCreator/commit';
import { CheckboxControl, RadioControl } from '../multi purpose/controls';
import DateTimePicker from '../multi purpose/DateTimePicker/DateTimePicker';
import ScrollWheel from '../multi purpose/DateTimePicker/ScrollWheel';
import Icon from '../multi purpose/icons';
import FileSelect from '../certificate creator/fileselect';
import Cell from '../tooth timer/Cell';
import SvgCreator from '../SvgCreator/SvgCreator';
import styles from './react-library.module.scss';

const iconNames = ['spark', 'clock', 'database', 'terminal', 'tooth', 'upload'] as const;
const wheelValues = Array.from({ length: 13 }, (_, index) => index);
const pagePreviews: Record<string, string> = {
    'tools-commit-page': '/commit',
    'tools-timer-page': '/timer',
    'tools-svg-page': '/svg-creator',
    'tools-sql-page': '/sql',
    'tools-certificate-page': '/certificate',
};

export function hasLivePreview(id: string) {
    return id === 'tools-svg-color-picker'
        || id === 'tools-checkbox-control'
        || id === 'tools-radio-control'
        || id === 'tools-icon'
        || id === 'tools-datetime-picker'
        || id === 'tools-scroll-wheel'
        || id === 'tools-commit-creator'
        || id === 'tools-timer-cell'
        || id === 'tools-file-select'
        || id === 'tools-svg-creator'
        || Boolean(pagePreviews[id]);
}

export default function LiveModulePreview({ entry }: { entry: Pick<ReactLibraryMetadata, 'id' | 'moduleName'> }) {
    const [color, setColor] = useState('#557eaa');
    const [checked, setChecked] = useState(true);
    const [selectedRadio, setSelectedRadio] = useState('flat');
    const [iconName, setIconName] = useState<(typeof iconNames)[number]>('spark');
    const [wheelValue, setWheelValue] = useState(6);
    const [date, setDate] = useState(() => new Date(2025, 3, 18, 10, 20, 30));
    const pagePreview = pagePreviews[entry.id];

    if (pagePreview) {
        return <iframe className={styles.pagePreview} src={pagePreview} title={`Live ${entry.moduleName} preview`} loading="lazy" />;
    }

    switch (entry.id) {
        case 'tools-svg-color-picker':
            return <div className={styles.demoLine}><ColorPicker id="library-color" label="Preview" value={color} onChange={setColor} /><output>{color}</output></div>;
        case 'tools-checkbox-control':
            return <CheckboxControl id="library-checkbox" label="Enable the sample option" description="This is a live controlled checkbox." checked={checked} onChange={setChecked} />;
        case 'tools-radio-control':
            return <div className={styles.demoStack}>
                <RadioControl id="library-radio-flat" name="library-projection" label="Flat projection" checked={selectedRadio === 'flat'} onChange={() => setSelectedRadio('flat')} />
                <RadioControl id="library-radio-perspective" name="library-projection" label="Perspective projection" checked={selectedRadio === 'perspective'} onChange={() => setSelectedRadio('perspective')} />
                <output>Selected: {selectedRadio}</output>
            </div>;
        case 'tools-icon':
            return <div className={styles.demoLine}>
                <select aria-label="Choose icon preview" value={iconName} onChange={event => setIconName(event.target.value as (typeof iconNames)[number])}>
                    {iconNames.map(name => <option key={name} value={name}>{name}</option>)}
                </select>
                <span className={styles.iconPreview}><Icon name={iconName} size={34} /></span>
            </div>;
        case 'tools-datetime-picker':
            return <DateTimePicker value={date} onChange={setDate} />;
        case 'tools-scroll-wheel':
            return <div className={styles.wheelPreview}><ScrollWheel label="SAMPLE VALUE" values={wheelValues} value={wheelValue} onChange={setWheelValue} orientation="horizontal" formatValue={value => String(value).padStart(2, '0')} /></div>;
        case 'tools-commit-creator':
            return <CommitCreator />;
        case 'tools-timer-cell':
            return <div className={styles.demoLine}><Cell tag="QUADRANTS" value="2 / 4" width={7} /><Cell tag="TOTAL" value="5 / 12" width={7} /></div>;
        case 'tools-file-select':
            return <FileSelect />;
        case 'tools-svg-creator':
            return <SvgCreator />;
        default:
            return null;
    }
}

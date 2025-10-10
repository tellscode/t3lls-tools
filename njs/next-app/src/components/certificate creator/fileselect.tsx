import scss from './fileselect.module.scss';
import { useState } from 'react';
import { CheckboxControl } from '../multi purpose/controls';
import Icon from '../multi purpose/icons';

export default function FileSelect() {

    const [isChecked, setIsChecked] = useState(false);

    const [fileName, setFileName] = useState('');

    return (
        <div className={scss.container}>
            <div className={scss.main}>
                {isChecked ? (
                    <label className={scss.uploadBox}>
                        <input type="file" accept=".json,.csv" onChange={event => setFileName(event.target.files?.[0]?.name || '')} />
                        <Icon name="upload" size={22} />
                        <strong>{fileName || 'Choose a config file'}</strong>
                        <span>{fileName ? 'ready to use' : 'JSON or CSV · click to browse'}</span>
                    </label>
                ) : (
                    <div className={scss.defaultFile}><Icon name="certificate" size={21} /><span><strong>starter-config.json</strong><small>default field set</small></span></div>
                )}
            </div>
            <div className={scss.modeRow}>
                <CheckboxControl id="custom-config" label="Use custom file" checked={isChecked} onChange={setIsChecked} description="swap the starter schema" />
            </div>
        </div>
    )
}
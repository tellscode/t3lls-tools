import Icon from './icons';
import styles from './controls.module.scss';

type CheckboxControlProps = {
    id: string;
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    description?: string;
    disabled?: boolean;
};

type RadioControlProps = {
    id: string;
    name: string;
    label: string;
    checked: boolean;
    onChange: () => void;
    description?: string;
};

export function CheckboxControl({ id, label, checked, onChange, description, disabled = false }: CheckboxControlProps) {
    return (
        <label className={`${styles.control} ${disabled ? styles.disabled : ''}`} htmlFor={id}>
            <input id={id} type="checkbox" checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)} />
            <span className={styles.checkbox} aria-hidden="true">{checked && <Icon name="check" size={13} strokeWidth={2.6} />}</span>
            <span className={styles.controlCopy}>
                <span className={styles.controlLabel}>{label}</span>
                {description && <span className={styles.controlDescription}>{description}</span>}
            </span>
        </label>
    );
}

export function RadioControl({ id, name, label, checked, onChange, description }: RadioControlProps) {
    return (
        <label className={styles.control} htmlFor={id}>
            <input id={id} name={name} type="radio" checked={checked} onChange={onChange} />
            <span className={styles.radio} aria-hidden="true"><span /></span>
            <span className={styles.controlCopy}>
                <span className={styles.controlLabel}>{label}</span>
                {description && <span className={styles.controlDescription}>{description}</span>}
            </span>
        </label>
    );
}
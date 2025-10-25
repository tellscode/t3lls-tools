import type { Copy, Locale } from '../types';
import en from './en';
import zh from './zh';

const copies: Record<Locale, Copy> = { en, zh };

export function getCopy(locale: Locale) {
    return copies[locale];
}

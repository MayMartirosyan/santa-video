import hy from './dictionaries/hy';
import ru from './dictionaries/ru';
import en from './dictionaries/en';
import { DEFAULT_LOCALE } from './config';

const dictionaries = { hy, ru, en };

export const getDictionary = (locale) => dictionaries[locale] || dictionaries[DEFAULT_LOCALE];

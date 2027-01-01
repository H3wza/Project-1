// The window with the legal pages and your data (components/Info.tsx). It can be opened from anywhere, also with an address such as #privacy.
import { createStore } from './store';

export const PAGES = { about: 'About', data: 'Your data', privacy: 'Privacy', terms: 'Terms of use', safety: 'Staying safe', ai: 'How AI is used', storage: 'Storage and cookies', copyright: 'Copyright', contact: 'Contact' };
export type Paper = keyof typeof PAGES;
/** `list` shows all of them to choose from. Empty is closed. */
export const info = createStore<Paper | 'list' | ''>('');
export const isPaper = (name: string): name is Paper => Object.hasOwn(PAGES, name);

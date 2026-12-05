import type { TKey } from '../i18n';

export interface SectionLink {
  id: string;
  to: string;
  labelKey: TKey;
  end?: boolean;
}

export const sectionLinks: SectionLink[] = [
  { id: 'courses', to: '/', labelKey: 'sectionCourses', end: true },
  { id: 'book', to: '/book', labelKey: 'sectionBook' },
  { id: 'texts', to: '/texts', labelKey: 'sectionTexts' },
  { id: 'words', to: '/words', labelKey: 'sectionWords' },
  { id: 'pictures', to: '/pictures', labelKey: 'sectionPictures' },
  { id: 'dictionary', to: '/dictionary', labelKey: 'sectionDictionary' },
  { id: 'match', to: '/match', labelKey: 'sectionMatch' },
  { id: 'spelling', to: '/spelling', labelKey: 'sectionSpelling' },
  { id: 'writing', to: '/writing', labelKey: 'sectionWriting' },
  { id: 'speaking', to: '/speaking', labelKey: 'sectionSpeaking' },
];

export const menuPaths = new Set(sectionLinks.map((link) => link.to));

const menuBases = [...menuPaths].filter((path) => path !== '/');

export function isMenuPath(pathname: string): boolean {
  if (pathname === '/') return true;
  return menuBases.some((base) => pathname === base || pathname.startsWith(`${base}/`));
}

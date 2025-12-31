import { SajuResult, SectionContent } from '../types';

const STORAGE_KEYS = {
  saved: 'saju_saved',
  auth: 'saju_authed',
  lang: 'saju_lang',
  textSize: 'saju_text_size'
} as const;

const safeParse = (value: string | null): unknown[] => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const emptySection = (title: string): SectionContent => ({
  title,
  conclusion: '',
  reasons: [],
  tips: [],
  warning: ''
});

const decodeUnicodeEscapes = (value: any): any => {
  if (typeof value === 'string') {
    return value
      .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
        String.fromCharCode(parseInt(hex, 16))
      )
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t');
  }
  if (Array.isArray(value)) {
    return value.map(decodeUnicodeEscapes);
  }
  if (value && typeof value === 'object') {
    const output: Record<string, any> = {};
    for (const [key, entry] of Object.entries(value)) {
      output[key] = decodeUnicodeEscapes(entry);
    }
    return output;
  }
  return value;
};

const normalizeResult = (result: SajuResult): SajuResult => {
  const decoded = decodeUnicodeEscapes(result) as SajuResult;
  const now = new Date().toISOString();
  const sections = decoded.sections || {
    personality: emptySection('Personality'),
    careerWealth: emptySection('Career & Wealth'),
    relationship: emptySection('Relationship'),
    health: emptySection('Health'),
    yearly: emptySection('Yearly'),
    advice: emptySection('Advice')
  };

  return {
    ...decoded,
    id: decoded.id || `${Date.now()}`,
    createdAt: decoded.createdAt || now,
    userName: decoded.userName || 'User',
    type: decoded.type || 'saju',
    summary: decoded.summary || '',
    isBirthTimeUnknown: !!decoded.isBirthTimeUnknown,
    sections: {
      personality: sections.personality || emptySection('Personality'),
      careerWealth: sections.careerWealth || emptySection('Career & Wealth'),
      relationship: sections.relationship || emptySection('Relationship'),
      health: sections.health || emptySection('Health'),
      yearly: sections.yearly || emptySection('Yearly'),
      advice: sections.advice || emptySection('Advice')
    },
    fiveElements: decoded.fiveElements || {
      wood: 0,
      fire: 0,
      earth: 0,
      metal: 0,
      water: 0
    },
    pillars: decoded.pillars || {
      year: { stem: '-', branch: '-' },
      month: { stem: '-', branch: '-' },
      day: { stem: '-', branch: '-' },
      hour: { stem: '-', branch: '-' }
    }
  };
};

export const getSavedResults = (): SajuResult[] => {
  const raw = safeParse(localStorage.getItem(STORAGE_KEYS.saved));
  return raw.map(item => normalizeResult(item as SajuResult));
};

export const updateSavedResults = (list: SajuResult[]): SajuResult[] => {
  const normalized = list.map(normalizeResult);
  localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(normalized));
  return normalized;
};

export const saveResult = (result: SajuResult): SajuResult[] => {
  const normalized = normalizeResult(result);
  const list = getSavedResults().filter(item => item.id !== normalized.id);
  const next = [normalized, ...list];
  localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(next));
  return next;
};

export const deleteSavedResult = (id: string): SajuResult[] => {
  const next = getSavedResults().filter(item => item.id !== id);
  localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(next));
  return next;
};

export const renameSavedResult = (id: string, userName: string): SajuResult[] => {
  const next = getSavedResults().map(item =>
    item.id === id ? { ...item, userName } : item
  );
  localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(next));
  return next;
};

export const getSavedResultById = (id?: string | null): SajuResult | null => {
  if (!id) return null;
  return getSavedResults().find(item => item.id === id) || null;
};

export const getAuthState = (): boolean => localStorage.getItem(STORAGE_KEYS.auth) === 'true';
export const setAuthState = (value: boolean): void => {
  localStorage.setItem(STORAGE_KEYS.auth, value ? 'true' : 'false');
};

export const getLanguageSetting = (): string | null => localStorage.getItem(STORAGE_KEYS.lang);
export const setLanguageSetting = (value: string): void => {
  localStorage.setItem(STORAGE_KEYS.lang, value);
};

export const getTextSizeSetting = (): string | null => localStorage.getItem(STORAGE_KEYS.textSize);
export const setTextSizeSetting = (value: string): void => {
  localStorage.setItem(STORAGE_KEYS.textSize, value);
};

export const clearAllData = (): void => {
  Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
};

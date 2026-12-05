import { useEffect, useState } from 'react';
import { readJSON, writeJSON } from './storage';

export interface ProfileField {
  id: string;
  lt: string;
  ru: string;
}

export const profileFields: ProfileField[] = [
  { id: 'vardas', lt: 'Vardas', ru: 'Имя' },
  { id: 'profesija', lt: 'Profesija', ru: 'Профессия' },
  { id: 'gyvenimas', lt: 'Gyvenimas', ru: 'Где живёте' },
  { id: 'mityba', lt: 'Mityba', ru: 'Питание' },
  { id: 'pomegiai', lt: 'Pomėgiai', ru: 'Хобби' },
];

const KEY = 'ltk:profile';

export type Profile = Record<string, string>;

function emptyProfile(): Profile {
  return Object.fromEntries(profileFields.map((field) => [field.id, '']));
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile>(() => {
    const saved = readJSON<Profile>(KEY, {});
    return { ...emptyProfile(), ...saved };
  });

  useEffect(() => {
    writeJSON(KEY, profile);
  }, [profile]);

  const setField = (id: string, value: string) => {
    setProfile((current) => ({ ...current, [id]: value }));
  };

  return { profile, setField };
}

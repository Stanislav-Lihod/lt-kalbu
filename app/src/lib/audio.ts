import { useEffect, useState } from 'react';
import { speakLt, stopSpeaking } from './speak';
import { readJSON, writeJSON } from './storage';

export interface AudioEntry {
  file: string;
  duration: number;
}

export interface AudioManifest {
  voice: string;
  scale: number;
  entries: Record<string, AudioEntry>;
}

const RATE_KEY = 'ltk:audio:rate';
const DEFAULT_RATE = 1;

interface AudioIndex {
  sections: Record<string, number>;
}

const manifests = new Map<string, Promise<AudioManifest | null>>();
let indexPromise: Promise<AudioIndex | null> | null = null;
let player: HTMLAudioElement | null = null;

export function normalizeLt(text: string): string {
  return text.normalize('NFC').replace(/\s+/g, ' ').trim();
}

function loadAudioIndex(): Promise<AudioIndex | null> {
  if (!indexPromise) {
    indexPromise = fetch('/audio/index.json')
      .then((response) => (response.ok ? (response.json() as Promise<AudioIndex>) : null))
      .catch(() => null);
  }
  return indexPromise;
}

export function loadAudioManifest(section: string): Promise<AudioManifest | null> {
  if (!section) return Promise.resolve(null);
  const hit = manifests.get(section);
  if (hit) return hit;
  const promise = loadAudioIndex()
    .then((index) => {
      if (index && !(section in index.sections)) return null;
      return fetch(`/audio/${section}.json`).then((response) =>
        response.ok ? (response.json() as Promise<AudioManifest>) : null,
      );
    })
    .catch(() => null);
  manifests.set(section, promise);
  return promise;
}

export function useAudioManifest(section: string): AudioManifest | null {
  const [state, setState] = useState<{ section: string; manifest: AudioManifest | null }>({
    section: '',
    manifest: null,
  });

  useEffect(() => {
    if (!section) return undefined;
    let cancelled = false;
    void loadAudioManifest(section).then((loaded) => {
      if (!cancelled) setState({ section, manifest: loaded });
    });
    return () => {
      cancelled = true;
    };
  }, [section]);

  return state.section === section ? state.manifest : null;
}

export function findAudio(manifest: AudioManifest | null, text: string): string | undefined {
  return manifest?.entries[normalizeLt(text)]?.file;
}

export function getAudioRate(): number {
  const stored = readJSON<number>(RATE_KEY, DEFAULT_RATE);
  return typeof stored === 'number' && stored > 0 ? stored : DEFAULT_RATE;
}

export function setAudioRate(rate: number): void {
  writeJSON(RATE_KEY, rate);
}

export function stopPlayback(): void {
  try {
    player?.pause();
  } catch {
    void 0;
  }
  stopSpeaking();
}

async function playFile(file: string): Promise<void> {
  if (!player) player = new Audio();
  player.pause();
  player.src = file;
  player.playbackRate = getAudioRate();
  const media = player as HTMLAudioElement & { preservesPitch?: boolean };
  media.preservesPitch = true;
  await player.play();
}

export function playLt(text: string, file?: string): void {
  if (!file) {
    stopPlayback();
    speakLt(text);
    return;
  }
  stopSpeaking();
  void playFile(file).catch(() => speakLt(text));
}

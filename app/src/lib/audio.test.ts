import { describe, expect, it } from 'vitest';
import { findAudio, normalizeLt } from './audio';
import type { AudioManifest } from './audio';

const manifest: AudioManifest = {
  voice: 'ingute',
  scale: 1.3,
  entries: {
    'Laba diena': { file: '/audio/test/laba.m4a', duration: 1.2 },
  },
};

describe('audio', () => {
  it('нормализует текст для поиска в манифесте', () => {
    expect(normalizeLt('  Laba   diena\n')).toBe('Laba diena');
  });

  it('находит файл по нормализованному тексту', () => {
    expect(findAudio(manifest, ' Laba  diena ')).toBe('/audio/test/laba.m4a');
  });

  it('возвращает undefined для неизвестного текста', () => {
    expect(findAudio(manifest, 'Labas vakaras')).toBeUndefined();
    expect(findAudio(null, 'Laba diena')).toBeUndefined();
  });
});

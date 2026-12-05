export interface RecognitionAlternative {
  transcript: string;
}

export interface RecognitionResult {
  length: number;
  [index: number]: RecognitionAlternative;
}

export interface RecognitionResultList {
  length: number;
  [index: number]: RecognitionResult;
}

export interface RecognitionEvent {
  results: RecognitionResultList;
}

export interface RecognitionErrorEvent {
  error: string;
}

export interface RecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type RecognitionConstructor = new () => RecognitionInstance;

type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

export function getRecognition(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const speechWindow = window as SpeechWindow;
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null;
}

export function readTranscript(event: RecognitionEvent): string {
  return Array.from({ length: event.results.length }, (_, index) => event.results[index])
    .map((result) => result?.[0]?.transcript ?? '')
    .join(' ')
    .trim();
}

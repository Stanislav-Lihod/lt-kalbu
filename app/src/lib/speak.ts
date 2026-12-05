export function findLtVoice(): SpeechSynthesisVoice | null {
  try {
    const synth = window.speechSynthesis;
    if (!synth) return null;
    const voices = synth.getVoices();
    return (
      voices.find((voice) => voice.lang?.toLowerCase().startsWith('lt-lt')) ??
      voices.find((voice) => voice.lang?.toLowerCase().startsWith('lt')) ??
      null
    );
  } catch {
    return null;
  }
}

export function hasSpeechSynthesis(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakLt(text: string, rate = 0.9): void {
  try {
    const synth = window.speechSynthesis;
    if (!synth || !text) return;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'lt-LT';
    utterance.rate = rate;
    const voice = findLtVoice();
    if (voice) utterance.voice = voice;
    synth.speak(utterance);
  } catch {
    void 0;
  }
}

export function stopSpeaking(): void {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    void 0;
  }
}

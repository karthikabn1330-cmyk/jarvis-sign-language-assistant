// Speech Service encapsulating Web Speech API: SpeechSynthesis (TTS) and SpeechRecognition (STT)

export interface TTSOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  voiceURI?: string;
  lang?: string;
}

class SpeechService {
  private synth: SpeechSynthesis | null = null;
  private lastSpokenText: string = '';
  private lastSpokenTime: number = 0;
  private speechCooldownMs: number = 2200;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      // Trigger async voice loading in Chrome/Edge
      this.synth.getVoices();
    }
  }

  // ===================== TEXT-TO-SPEECH (TTS) =====================

  public isTTSAvailable(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public getVoices(): SpeechSynthesisVoice[] {
    if (!this.synth) return [];
    return this.synth.getVoices();
  }

  public speak(
    text: string,
    options?: TTSOptions,
    force: boolean = false
  ): Promise<boolean> {
    return new Promise((resolve) => {
      if (!this.synth) {
        resolve(false);
        return;
      }

      const cleanText = text.trim();
      if (!cleanText) {
        resolve(false);
        return;
      }

      const now = Date.now();
      if (!force && cleanText.toLowerCase() === this.lastSpokenText.toLowerCase() && (now - this.lastSpokenTime) < this.speechCooldownMs) {
        resolve(false);
        return;
      }

      this.stop();

      const targetLang = options?.lang || 'en-IN';
      const langPrefix = targetLang.split('-')[0].toLowerCase();

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = options?.rate ?? 1.0;
      utterance.pitch = options?.pitch ?? 1.0;
      utterance.volume = options?.volume ?? 1.0;
      utterance.lang = targetLang;

      const voices = this.synth.getVoices();
      if (options?.voiceURI) {
        const found = voices.find(v => v.voiceURI === options.voiceURI);
        if (found) utterance.voice = found;
      } else {
        // Prefer exact language voice first, then prefix match
        const exactVoice = voices.find(v => v.lang.toLowerCase() === targetLang.toLowerCase());
        const prefixVoice = voices.find(v => v.lang.toLowerCase().startsWith(langPrefix) && (v.name.includes('Google') || v.name.includes('Natural')))
          || voices.find(v => v.lang.toLowerCase().startsWith(langPrefix));
        if (exactVoice) utterance.voice = exactVoice;
        else if (prefixVoice) utterance.voice = prefixVoice;
      }

      utterance.onend = () => resolve(true);
      utterance.onerror = () => resolve(false);

      this.lastSpokenText = cleanText;
      this.lastSpokenTime = now;

      this.synth.speak(utterance);
    });
  }

  public pause(): void {
    if (this.synth && this.synth.speaking && !this.synth.paused) {
      this.synth.pause();
    }
  }

  public resume(): void {
    if (this.synth && this.synth.paused) {
      this.synth.resume();
    }
  }

  public stop(): void {
    if (this.synth) {
      this.synth.cancel();
    }
  }

  public repeat(): void {
    if (this.lastSpokenText) {
      this.speak(this.lastSpokenText, undefined, true);
    }
  }

  // ===================== SPEECH-TO-TEXT (STT) =====================

  public isSTTAvailable(): boolean {
    if (typeof window === 'undefined') return false;
    return !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }

  public createRecognizer(
    onResult: (transcript: string, isFinal: boolean) => void,
    onError: (errorMsg: string) => void,
    onStateChange: (isListening: boolean) => void,
    lang: string = 'ta-IN'
  ) {
    if (!this.isSTTAvailable()) {
      onError('Speech recognition requires Google Chrome or Microsoft Edge.');
      return null;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognizer = new SpeechRecognition();

    recognizer.continuous = true;
    recognizer.interimResults = true;
    recognizer.maxAlternatives = 1;
    recognizer.lang = lang;

    recognizer.onstart = () => {
      onStateChange(true);
    };

    recognizer.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const piece = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalTranscript += piece + ' ';
        } else {
          interimTranscript += piece;
        }
      }

      if (finalTranscript.trim()) {
        onResult(finalTranscript.trim(), true);
      }
      if (interimTranscript.trim()) {
        onResult(interimTranscript.trim(), false);
      }
    };

    recognizer.onerror = (event: any) => {
      // 'no-speech' and 'aborted' are normal transient states
      if (event.error === 'no-speech' || event.error === 'aborted') {
        return;
      }
      let errText = `Microphone error (${event.error})`;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        errText = 'Microphone permission denied. Please allow microphone access in your browser.';
      } else if (event.error === 'audio-capture') {
        errText = 'No microphone hardware found.';
      } else if (event.error === 'network') {
        errText = 'Speech recognition network error. Check internet connection.';
      }
      onError(errText);
      onStateChange(false);
    };

    recognizer.onend = () => {
      onStateChange(false);
    };

    return recognizer;
  }
}

export const speechService = new SpeechService();

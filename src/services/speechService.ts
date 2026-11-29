// Speech Service encapsulating Web Speech API: SpeechSynthesis (TTS) and SpeechRecognition (STT)

export interface TTSOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  voiceURI?: string;
}

class SpeechService {
  private synth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private recognition: any = null;
  private lastSpokenText: string = '';
  private lastSpokenTime: number = 0;
  private speechCooldownMs: number = 2500; // 2.5s cooldown to prevent speech loop

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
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
        console.warn('SpeechSynthesis not supported in this browser.');
        resolve(false);
        return;
      }

      const cleanText = text.trim();
      if (!cleanText) {
        resolve(false);
        return;
      }

      // Check cooldown if repeating same word automatically
      const now = Date.now();
      if (!force && cleanText.toLowerCase() === this.lastSpokenText.toLowerCase() && (now - this.lastSpokenTime) < this.speechCooldownMs) {
        // Cooldown active
        resolve(false);
        return;
      }

      this.stop(); // Stop ongoing speech

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = options?.rate ?? 1.0;
      utterance.pitch = options?.pitch ?? 1.0;
      utterance.volume = options?.volume ?? 1.0;
      utterance.lang = 'en-US';

      // Pick preferred English voice if available
      const voices = this.synth.getVoices();
      if (options?.voiceURI) {
        const found = voices.find(v => v.voiceURI === options.voiceURI);
        if (found) utterance.voice = found;
      } else {
        const naturalVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha')));
        if (naturalVoice) utterance.voice = naturalVoice;
      }

      utterance.onend = () => {
        this.currentUtterance = null;
        resolve(true);
      };

      utterance.onerror = (e) => {
        console.warn('SpeechSynthesis error:', e);
        this.currentUtterance = null;
        resolve(false);
      };

      this.lastSpokenText = cleanText;
      this.lastSpokenTime = now;
      this.currentUtterance = utterance;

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
      this.currentUtterance = null;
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
    lang: string = 'en-US'
  ) {
    if (!this.isSTTAvailable()) {
      onError('Web SpeechRecognition API is not supported in this browser. Please use Google Chrome or Edge, or enter text manually.');
      return null;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognizer = new SpeechRecognition();

    recognizer.continuous = true;
    recognizer.interimResults = true;
    recognizer.lang = lang;

    recognizer.onstart = () => {
      onStateChange(true);
    };

    recognizer.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      if (finalTranscript.trim()) {
        onResult(finalTranscript.trim(), true);
      } else if (interimTranscript.trim()) {
        onResult(interimTranscript.trim(), false);
      }
    };

    recognizer.onerror = (event: any) => {
      // 'no-speech' is a normal transient timeout when the user pauses talking
      if (event.error === 'no-speech') {
        return;
      }
      let errText = 'Microphone speech recognition error';
      if (event.error === 'not-allowed') {
        errText = 'Microphone permission denied. Please allow microphone access in your browser.';
      } else if (event.error === 'network') {
        errText = 'Speech recognition network connection error.';
      }
      onError(errText);
      onStateChange(false);
    };

    recognizer.onend = () => {
      // Will be handled by the caller or auto-restarted
      onStateChange(false);
    };

    return recognizer;
  }
}

export const speechService = new SpeechService();

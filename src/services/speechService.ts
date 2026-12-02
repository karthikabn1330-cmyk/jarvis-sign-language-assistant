// Speech Service encapsulating Web Speech API: SpeechSynthesis (TTS) and SpeechRecognition (STT)

export interface TTSOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  voiceURI?: string;
  lang?: string;
}

export interface ContinuousSpeechSession {
  stop: () => void;
  changeLanguage: (newLang: string) => void;
}

class SpeechService {
  private synth: SpeechSynthesis | null = null;
  private lastSpokenText: string = '';
  private lastSpokenTime: number = 0;
  private speechCooldownMs: number = 2200;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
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

  // ===================== ROBUST SPEECH-TO-TEXT SESSION =====================

  public isSTTAvailable(): boolean {
    if (typeof window === 'undefined') return false;
    return !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }

  /**
   * Starts a clean continuous speech recognition session that never blinks on rapid failures
   * and instantiates fresh SpeechRecognition objects on natural browser pauses.
   */
  public startContinuousSession(
    initialLang: string,
    callbacks: {
      onResult: (transcript: string, isFinal: boolean) => void;
      onError: (errorMsg: string) => void;
      onStateChange: (isListening: boolean) => void;
    }
  ): ContinuousSpeechSession | null {
    if (!this.isSTTAvailable()) {
      callbacks.onError('Voice recognition requires Google Chrome or Microsoft Edge.');
      return null;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    let activeLang = initialLang;
    let stoppedByUser = false;
    let currentRec: any = null;
    let restartTimer: number | null = null;
    let lastStartTime = 0;
    let rapidFailures = 0;
    let fatalErrorOccurred = false;

    const launchInstance = () => {
      if (stoppedByUser || fatalErrorOccurred) return;

      try {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        rec.lang = activeLang;
        currentRec = rec;
        lastStartTime = Date.now();

        rec.onstart = () => {
          if (stoppedByUser) {
            try { rec.stop(); } catch {}
            return;
          }
          callbacks.onStateChange(true);
        };

        rec.onresult = (event: any) => {
          rapidFailures = 0; // Healthy audio received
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
            callbacks.onResult(finalTranscript.trim(), true);
          }
          if (interimTranscript.trim()) {
            callbacks.onResult(interimTranscript.trim(), false);
          }
        };

        rec.onerror = (event: any) => {
          const code = event?.error || 'unknown';
          if (code === 'no-speech') {
            // Normal silence pause
            return;
          }
          if (code === 'aborted' && stoppedByUser) {
            return;
          }

          let errText = '';
          let isFatal = false;

          if (code === 'not-allowed' || code === 'service-not-allowed') {
            errText = 'Microphone permission denied. Click the lock/site icon in the address bar and allow Microphone.';
            isFatal = true;
          } else if (code === 'audio-capture') {
            errText = 'No microphone detected or microphone is in use by another app.';
            isFatal = true;
          } else if (code === 'network') {
            errText = 'Browser speech service could not connect (network error). Ensure Chrome/Edge has internet access, or type text below.';
            isFatal = true;
          } else if (code === 'language-not-supported') {
            errText = `Speech recognition language "${activeLang}" is not supported by this browser. Try English (India) or Hindi/Tamil.`;
            isFatal = true;
          } else {
            errText = `Speech recognition paused (${code}).`;
          }

          if (isFatal) {
            fatalErrorOccurred = true;
            stoppedByUser = true;
            callbacks.onError(errText);
            callbacks.onStateChange(false);
          }
        };

        rec.onend = () => {
          if (stoppedByUser || fatalErrorOccurred) {
            callbacks.onStateChange(false);
            return;
          }

          const elapsed = Date.now() - lastStartTime;
          if (elapsed < 900) {
            rapidFailures += 1;
          } else {
            rapidFailures = 0;
          }

          if (rapidFailures >= 2) {
            // Stop blinking! Report the issue clearly instead of looping forever.
            fatalErrorOccurred = true;
            stoppedByUser = true;
            callbacks.onStateChange(false);
            callbacks.onError('Browser speech recognition stopped immediately. Check microphone access in Chrome/Edge or disable ad/privacy blockers.');
            return;
          }

          // Natural Chrome continuous segment timeout -> create fresh instance seamlessly
          if (restartTimer) clearTimeout(restartTimer);
          restartTimer = window.setTimeout(() => {
            if (!stoppedByUser && !fatalErrorOccurred) {
              launchInstance();
            }
          }, 180);
        };

        rec.start();
      } catch (err: any) {
        fatalErrorOccurred = true;
        callbacks.onStateChange(false);
        callbacks.onError('Could not start microphone: ' + (err?.message || 'Busy'));
      }
    };

    launchInstance();

    return {
      stop: () => {
        stoppedByUser = true;
        if (restartTimer) clearTimeout(restartTimer);
        if (currentRec) {
          try { currentRec.abort(); } catch {}
          currentRec = null;
        }
        callbacks.onStateChange(false);
      },
      changeLanguage: (newLang: string) => {
        if (newLang === activeLang) return;
        activeLang = newLang;
        rapidFailures = 0;
        fatalErrorOccurred = false;
        if (restartTimer) clearTimeout(restartTimer);
        if (currentRec) {
          try { currentRec.abort(); } catch {}
          currentRec = null;
        }
        if (!stoppedByUser) {
          restartTimer = window.setTimeout(launchInstance, 150);
        }
      },
    };
  }
}

export const speechService = new SpeechService();

// Speech Service encapsulating Web Speech API: SpeechSynthesis (TTS) and SpeechRecognition (STT)
// Features: Automatic Echo Prevention (pauses STT while TTS speaks + 350ms tail guard) & Male/Female Voice Selection

export type VoiceGender = 'female' | 'male';

export interface TTSOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  voiceURI?: string;
  lang?: string;
  gender?: VoiceGender;
}

export interface ContinuousSpeechSession {
  stop: () => void;
  changeLanguage: (newLang: string) => void;
}

const MALE_VOICE_HINTS = [
  'male', 'ravi', 'prabhat', 'valluvar', 'madhur', 'mohan', 'hemant',
  'david', 'mark', 'george', 'daniel', 'rishi', 'aaron', 'guy', 'christopher',
  'andrew', 'brian', 'ryan', 'eric', 'steffan', 'arjun', 'google uk english male'
];

const FEMALE_VOICE_HINTS = [
  'female', 'heera', 'neerja', 'pallavi', 'swara', 'shruti', 'kalpana',
  'zira', 'hazel', 'susan', 'samantha', 'jenny', 'aria', 'sara', 'lekha',
  'ananya', 'veena', 'karen', 'moira', 'tessa', 'google uk english female', 'google us english'
];

class SpeechService {
  private synth: SpeechSynthesis | null = null;
  private lastSpokenText: string = '';
  private lastSpokenEndTime: number = 0;
  private speechCooldownMs: number = 2200;
  private isSpeakingTTS: boolean = false;
  private defaultGender: VoiceGender = 'female';

  // Active STT session hooks for echo suppression
  private activePauseHook: (() => void) | null = null;
  private activeResumeHook: (() => void) | null = null;
  private resumeTimer: number | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.synth.getVoices();
    }
  }

  public setDefaultGender(gender: VoiceGender): void {
    this.defaultGender = gender;
  }

  public getDefaultGender(): VoiceGender {
    return this.defaultGender;
  }

  // ===================== TEXT-TO-SPEECH (TTS) =====================

  public isTTSAvailable(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public getVoices(): SpeechSynthesisVoice[] {
    if (!this.synth) return [];
    return this.synth.getVoices();
  }

  private pickVoiceForLanguageAndGender(
    voices: SpeechSynthesisVoice[],
    targetLang: string,
    gender: VoiceGender
  ): { voice: SpeechSynthesisVoice | null; matchedGender: boolean } {
    if (!voices || voices.length === 0) return { voice: null, matchedGender: false };

    const langLower = targetLang.toLowerCase();
    const langPrefix = langLower.split('-')[0];
    const hints = gender === 'male' ? MALE_VOICE_HINTS : FEMALE_VOICE_HINTS;

    const exactLangVoices = voices.filter(v => v.lang.toLowerCase() === langLower);
    const prefixLangVoices = voices.filter(v => v.lang.toLowerCase().startsWith(langPrefix));
    const pool = exactLangVoices.length > 0 ? exactLangVoices : prefixLangVoices;

    if (pool.length === 0) return { voice: null, matchedGender: false };

    const gendered = pool.find(v => {
      const n = v.name.toLowerCase();
      return hints.some(h => n.includes(h));
    });
    if (gendered) return { voice: gendered, matchedGender: true };

    // Fallback: pick natural/Google voice in same language
    const natural = pool.find(v => v.name.includes('Natural') || v.name.includes('Google')) || pool[0];
    return { voice: natural, matchedGender: false };
  }

  /**
   * Checks whether recognized STT text matches recent TTS speaker output (echo protection)
   */
  public isLikelyEcho(transcript: string): boolean {
    if (this.isSpeakingTTS) return true;
    const now = Date.now();
    if (!this.lastSpokenText || now - this.lastSpokenEndTime > 2200) return false;

    const normT = transcript.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
    const normS = this.lastSpokenText.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
    if (!normT || !normS) return false;

    if (normT === normS || normS.includes(normT) || normT.includes(normS)) {
      return true;
    }

    // Word overlap ratio check
    const wordsT = normT.split(/\s+/);
    const wordsS = new Set(normS.split(/\s+/));
    const overlap = wordsT.filter(w => wordsS.has(w)).length;
    return wordsT.length >= 2 && overlap / wordsT.length >= 0.7;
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
      if (!force && cleanText.toLowerCase() === this.lastSpokenText.toLowerCase() && (now - this.lastSpokenEndTime) < this.speechCooldownMs) {
        resolve(false);
        return;
      }

      this.stop();

      const targetLang = options?.lang || 'en-IN';
      const gender = options?.gender || this.defaultGender;
      const voices = this.synth.getVoices();
      const { voice, matchedGender } = this.pickVoiceForLanguageAndGender(voices, targetLang, gender);

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = options?.rate ?? 1.0;
      utterance.volume = options?.volume ?? 1.0;
      utterance.lang = targetLang;

      if (options?.voiceURI) {
        const found = voices.find(v => v.voiceURI === options.voiceURI);
        if (found) utterance.voice = found;
        utterance.pitch = options?.pitch ?? 1.0;
      } else {
        if (voice) utterance.voice = voice;
        // If OS lacks an explicit male/female voice for this language, adjust pitch clearly
        if (options?.pitch !== undefined) {
          utterance.pitch = options.pitch;
        } else if (!matchedGender) {
          utterance.pitch = gender === 'male' ? 0.82 : 1.12;
        } else {
          utterance.pitch = gender === 'male' ? 0.96 : 1.04;
        }
      }

      // Pause active microphone input BEFORE audio plays so speakers don't trigger mic!
      if (this.resumeTimer) {
        clearTimeout(this.resumeTimer);
        this.resumeTimer = null;
      }
      this.isSpeakingTTS = true;
      this.lastSpokenText = cleanText;
      this.activePauseHook?.();

      const finishTTS = (ok: boolean) => {
        this.isSpeakingTTS = false;
        this.lastSpokenEndTime = Date.now();
        // Wait 380ms for room speaker echo to decay before reopening microphone
        if (this.resumeTimer) clearTimeout(this.resumeTimer);
        this.resumeTimer = window.setTimeout(() => {
          if (!this.isSpeakingTTS) {
            this.activeResumeHook?.();
          }
        }, 380);
        resolve(ok);
      };

      utterance.onend = () => finishTTS(true);
      utterance.onerror = () => finishTTS(false);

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
    this.isSpeakingTTS = false;
  }

  public repeat(): void {
    if (this.lastSpokenText) {
      this.speak(this.lastSpokenText, undefined, true);
    }
  }

  // ===================== ECHO-SAFE SPEECH-TO-TEXT SESSION =====================

  public isSTTAvailable(): boolean {
    if (typeof window === 'undefined') return false;
    return !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }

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
    let pausedForTTS = false;
    let currentRec: any = null;
    let restartTimer: number | null = null;
    let lastStartTime = 0;
    let rapidFailures = 0;
    let fatalErrorOccurred = false;

    const launchInstance = () => {
      if (stoppedByUser || fatalErrorOccurred || pausedForTTS) return;

      try {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        rec.lang = activeLang;
        currentRec = rec;
        lastStartTime = Date.now();

        rec.onstart = () => {
          if (stoppedByUser || pausedForTTS) {
            try { rec.abort(); } catch {}
            return;
          }
          callbacks.onStateChange(true);
        };

        rec.onresult = (event: any) => {
          // Ignore any audio captured while TTS is playing or echo guard is active
          if (pausedForTTS || this.isSpeakingTTS) return;

          rapidFailures = 0;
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

          const finalClean = finalTranscript.trim();
          const interimClean = interimTranscript.trim();

          if (finalClean && !this.isLikelyEcho(finalClean)) {
            callbacks.onResult(finalClean, true);
          }
          if (interimClean && !this.isLikelyEcho(interimClean)) {
            callbacks.onResult(interimClean, false);
          }
        };

        rec.onerror = (event: any) => {
          const code = event?.error || 'unknown';
          if (code === 'no-speech') return;
          if (code === 'aborted' && (stoppedByUser || pausedForTTS)) return;

          let errText = '';
          let isFatal = false;

          if (code === 'not-allowed' || code === 'service-not-allowed') {
            errText = 'Microphone permission denied. Please allow Microphone access in your browser.';
            isFatal = true;
          } else if (code === 'audio-capture') {
            errText = 'No microphone detected or microphone is busy.';
            isFatal = true;
          } else if (code === 'network') {
            errText = 'Browser speech service could not connect (network error). Ensure Chrome/Edge has internet access.';
            isFatal = true;
          } else if (code === 'language-not-supported') {
            errText = `Speech language "${activeLang}" is not supported by this browser.`;
            isFatal = true;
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
          // If intentionally paused for TTS audio output, stay silently paused until resume hook!
          if (pausedForTTS) {
            return;
          }

          const elapsed = Date.now() - lastStartTime;
          if (elapsed < 900) {
            rapidFailures += 1;
          } else {
            rapidFailures = 0;
          }

          if (rapidFailures >= 2) {
            fatalErrorOccurred = true;
            stoppedByUser = true;
            callbacks.onStateChange(false);
            callbacks.onError('Speech recognition stopped immediately. Check Chrome/Edge microphone permissions.');
            return;
          }

          if (restartTimer) clearTimeout(restartTimer);
          restartTimer = window.setTimeout(() => {
            if (!stoppedByUser && !fatalErrorOccurred && !pausedForTTS) {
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

    // Register echo guard hooks
    this.activePauseHook = () => {
      pausedForTTS = true;
      if (restartTimer) clearTimeout(restartTimer);
      if (currentRec) {
        try { currentRec.abort(); } catch {}
        currentRec = null;
      }
    };

    this.activeResumeHook = () => {
      if (stoppedByUser || fatalErrorOccurred) return;
      pausedForTTS = false;
      rapidFailures = 0;
      launchInstance();
    };

    launchInstance();

    return {
      stop: () => {
        stoppedByUser = true;
        pausedForTTS = false;
        this.activePauseHook = null;
        this.activeResumeHook = null;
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
        if (!stoppedByUser && !pausedForTTS) {
          restartTimer = window.setTimeout(launchInstance, 150);
        }
      },
    };
  }
}

export const speechService = new SpeechService();

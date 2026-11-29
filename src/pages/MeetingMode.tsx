import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Mic, 
  MicOff, 
  Volume2, 
  Send, 
  Trash2, 
  CheckCircle, 
  Sparkles,
  MessageSquare,
  Languages,
  Radio,
  Camera,
  Activity
} from 'lucide-react';
import { CameraHandTracker } from '../components/CameraHandTracker';
import { SignVideoPlayer } from '../components/SignVideoPlayer';
import { signClassifier } from '../modules/signRecognition/classifier';
import { speechService } from '../services/speechService';
import { dictionaryService } from '../data/islDictionary';
import { translationService, SUPPORTED_LANGUAGES } from '../services/translationService';
import { HandDetectionResult, ConversationMessage, DictionaryEntry } from '../types';

interface MeetingModeProps {
  messages: ConversationMessage[];
  onAddMessage: (msg: Omit<ConversationMessage, 'id' | 'timestamp'>) => void;
  onClearMessages: () => void;
}

export const MeetingMode: React.FC<MeetingModeProps> = ({
  messages,
  onAddMessage,
  onClearMessages
}) => {
  // Sign Language State
  const [currentRecognition, setCurrentRecognition] = useState<{
    label: string;
    confidence: number;
    isKnown: boolean;
  }>({
    label: 'Detecting sign language...',
    confidence: 0,
    isKnown: false
  });
  const [stableRecognizedSign, setStableRecognizedSign] = useState<string | null>(null);
  const lastRecognizedRef = useRef<string | null>(null);
  const recognitionCounterRef = useRef<number>(0);
  const lastSpokenTimestampRef = useRef<number>(0);

  // Spoken Speech & Translation State
  const [selectedLanguage, setSelectedLanguage] = useState<string>('en-IN');
  const [isMicListening, setIsMicListening] = useState<boolean>(false);
  const [speechTranscript, setSpeechTranscript] = useState<string>('');
  const [translatedEnglishText, setTranslatedEnglishText] = useState<string>('');
  const [liveSpokenSubtitles, setLiveSpokenSubtitles] = useState<{ original: string; english: string; lang: string } | null>(null);
  const [manualInputText, setManualInputText] = useState<string>('');
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [activeDictionaryMatch, setActiveDictionaryMatch] = useState<DictionaryEntry | null>(
    dictionaryService.getEntries()[0] || null
  );

  const recognizerRef = useRef<any>(null);
  const shouldListenRef = useRef<boolean>(false);

  // 1. Gesture Classification Loop
  const handleHandsDetected = (detection: HandDetectionResult) => {
    if (detection.hands.length === 0) {
      setCurrentRecognition({
        label: 'Awaiting hand movement...',
        confidence: 0,
        isKnown: false
      });
      recognitionCounterRef.current = 0;
      return;
    }

    const result = signClassifier.classify(detection.hands);
    setCurrentRecognition({
      label: result.label,
      confidence: result.confidence,
      isKnown: result.isKnown
    });

    if (result.isKnown && result.label !== 'Unknown Sign') {
      if (lastRecognizedRef.current === result.label) {
        recognitionCounterRef.current += 1;
        if (recognitionCounterRef.current >= 6) {
          triggerAutoSpeech(result.label);
        }
      } else {
        lastRecognizedRef.current = result.label;
        recognitionCounterRef.current = 1;
      }
    } else {
      recognitionCounterRef.current = 0;
    }
  };

  const triggerAutoSpeech = (signLabel: string) => {
    const now = Date.now();
    if (signLabel === stableRecognizedSign && (now - lastSpokenTimestampRef.current) < 3000) {
      return;
    }

    lastSpokenTimestampRef.current = now;
    setStableRecognizedSign(signLabel);

    speechService.speak(signLabel);

    onAddMessage({
      sender: 'client',
      senderName: 'Sign Language Channel',
      text: signLabel,
      signLabel: signLabel,
      isSpoken: true
    });
  };

  // 2. Continuous Speech Recognition Setup with Auto-Restart
  const startSpeechEngine = useCallback((langCode: string) => {
    if (recognizerRef.current) {
      try {
        recognizerRef.current.stop();
      } catch (e) {}
    }

    const rec = speechService.createRecognizer(
      async (transcript, isFinal) => {
        setSpeechTranscript(transcript);
        
        // Instant Real-Time Translation
        const translation = await translationService.translateToEnglish(transcript, langCode);
        setTranslatedEnglishText(translation.englishText);

        setLiveSpokenSubtitles({
          original: transcript,
          english: translation.englishText,
          lang: translation.detectedLanguage
        });

        if (isFinal && transcript.trim()) {
          handleSpokenSubmission(transcript.trim(), translation.englishText, translation.detectedLanguage);
        }
      },
      (error) => {
        console.warn('Speech Engine Notice:', error);
        if (error.includes('denied')) {
          setSpeechError(error);
          setIsMicListening(false);
          shouldListenRef.current = false;
        }
      },
      (isListening) => {
        setIsMicListening(isListening);
        // If it stopped but user wants continuous listening, auto-restart
        if (!isListening && shouldListenRef.current) {
          setTimeout(() => {
            if (shouldListenRef.current) {
              try {
                recognizerRef.current?.start();
              } catch (err) {}
            }
          }, 300);
        }
      },
      langCode
    );

    if (rec) {
      recognizerRef.current = rec;
      try {
        rec.start();
        setIsMicListening(true);
        shouldListenRef.current = true;
        setSpeechError(null);
      } catch (e: any) {
        console.warn('Microphone start error:', e);
      }
    }
  }, []);

  const toggleMicListening = () => {
    if (isMicListening) {
      shouldListenRef.current = false;
      try {
        recognizerRef.current?.stop();
      } catch (e) {}
      setIsMicListening(false);
    } else {
      shouldListenRef.current = true;
      startSpeechEngine(selectedLanguage);
    }
  };

  // Switch language
  useEffect(() => {
    if (shouldListenRef.current) {
      startSpeechEngine(selectedLanguage);
    }
  }, [selectedLanguage, startSpeechEngine]);

  const handleSpokenSubmission = (original: string, english: string, sourceLang: string) => {
    const cleanEnglish = english.trim() || original.trim();
    if (!cleanEnglish) return;

    // Search dictionary
    const match = dictionaryService.findBestMatch(cleanEnglish);
    if (match) {
      setActiveDictionaryMatch(match);
    } else {
      setActiveDictionaryMatch({
        id: `query_${Date.now()}`,
        phrase: cleanEnglish,
        label: cleanEnglish.toUpperCase(),
        category: 'Professional communication',
        isVerifiedAvailable: false,
        description: `Spoken phrase: "${original}" (${sourceLang} -> English: "${cleanEnglish}"). Reference gesture syntax analyzed.`,
        grammarNote: 'Natural language sign mapping.'
      });
    }

    const displayText = sourceLang !== 'English' 
      ? `${original} [English: "${cleanEnglish}"]`
      : cleanEnglish;

    onAddMessage({
      sender: 'hearing',
      senderName: `Spoken Voice (${sourceLang})`,
      text: displayText,
      matchedDictionaryId: match?.id
    });
  };

  const handleManualTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInputText.trim()) return;
    const translation = await translationService.translateToEnglish(manualInputText, selectedLanguage);
    
    setLiveSpokenSubtitles({
      original: manualInputText,
      english: translation.englishText,
      lang: translation.detectedLanguage
    });

    handleSpokenSubmission(manualInputText, translation.englishText, translation.detectedLanguage);
    setManualInputText('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-semibold mb-1">
            <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            <span>DIRECT LIVE TRANSLATION SCREEN</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Sign Language & Spoken Voice Communication
          </h2>
          <p className="text-xs text-slate-400">
            Automated bidirectional translation &bull; Real-time gesture vocalization &bull; Multilingual speech transcription into English.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onClearMessages}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-rose-400 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        </div>
      </div>

      {/* Prominent Live Subtitles Box (Prominently displays speech translation on screen) */}
      {liveSpokenSubtitles && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950/60 via-slate-900 to-cyan-950/60 border border-cyan-500/40 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-3 animate-fade-in">
          <div className="space-y-1">
            <div className="text-[11px] font-mono text-cyan-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
              <span>LIVE VOICE TRANSCRIPT ({liveSpokenSubtitles.lang.toUpperCase()})</span>
            </div>
            <div className="text-sm text-slate-200">
              &quot;{liveSpokenSubtitles.original}&quot;
            </div>
          </div>

          <div className="md:text-right border-t md:border-t-0 md:border-l border-slate-700/60 pt-2 md:pt-0 md:pl-4">
            <div className="text-[11px] font-mono text-emerald-400 font-semibold uppercase">
              TRANSLATED ENGLISH
            </div>
            <div className="text-base md:text-lg font-black text-white font-mono">
              &quot;{liveSpokenSubtitles.english}&quot;
            </div>
          </div>
        </div>
      )}

      {/* Main Two-Panel Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ================= LEFT PANEL: SIGN LANGUAGE (CAMERA) ================= */}
        <div className="space-y-4 rounded-3xl bg-[#090f1d] border border-cyan-500/20 p-5 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></div>
                <h3 className="text-sm font-bold font-mono tracking-wider text-cyan-300 uppercase">
                  Sign Language Channel
                </h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800 text-cyan-400 font-semibold">
                AUTO-DETECTING &bull; SIGN $\to$ VOICE
              </span>
            </div>

            {/* Live Camera Hand Tracker with AutoStart Enabled */}
            <CameraHandTracker
              onHandsDetected={handleHandsDetected}
              heightClass="h-[320px]"
              showControls={true}
              autoStart={true}
            />

            {/* Real-time Translated Sign Text Display */}
            <div className="mt-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-mono">Real-Time Sign Translation:</span>
                <span className={`font-mono font-bold px-2 py-0.5 rounded text-[11px] ${
                  currentRecognition.isKnown 
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/60' 
                    : 'bg-slate-800 text-slate-400'
                }`}>
                  {currentRecognition.isKnown ? `${currentRecognition.confidence}% MATCH` : 'AUTO-TRACKING'}
                </span>
              </div>

              <div className="text-2xl md:text-3xl font-black text-cyan-300 font-mono">
                {currentRecognition.label}
              </div>

              {stableRecognizedSign && (
                <div className="text-xs text-emerald-400 flex items-center gap-1.5 pt-1">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Automatically Vocalized: &quot;{stableRecognizedSign}&quot;</span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 text-[11px] font-mono text-slate-500 flex items-center justify-between">
            <span>Gesture vocalization is automatic</span>
            <span className="text-cyan-400 font-semibold">Hands-free</span>
          </div>
        </div>

        {/* ================= RIGHT PANEL: SPOKEN VOICE CHANNEL ================= */}
        <div className="space-y-4 rounded-3xl bg-[#090f1d] border border-blue-500/20 p-5 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-blue-400 animate-pulse"></div>
                <h3 className="text-sm font-bold font-mono tracking-wider text-blue-300 uppercase">
                  Spoken Voice Channel
                </h3>
              </div>

              {/* Language Selector */}
              <div className="flex items-center gap-1.5">
                <Languages className="w-3.5 h-3.5 text-cyan-400" />
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-400 cursor-pointer"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.flag} {lang.name} ({lang.nativeName})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Sign Language Video Output */}
            <SignVideoPlayer
              entry={activeDictionaryMatch}
              heightClass="h-[320px]"
            />

            {/* Voice Input & Translation Controls */}
            <div className="mt-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <button
                  onClick={toggleMicListening}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isMicListening
                      ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_15px_rgba(244,63,94,0.4)] animate-pulse'
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-md'
                  }`}
                >
                  {isMicListening ? (
                    <>
                      <MicOff className="w-4 h-4" />
                      <span>Microphone Listening... (Click to Pause)</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" />
                      <span>Start Microphone (Listen & Translate)</span>
                    </>
                  )}
                </button>

                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800">
                  Translates to English
                </span>
              </div>

              {speechError && (
                <div className="text-xs text-rose-400 font-mono">
                  {speechError}
                </div>
              )}

              {/* Text Fallback Form */}
              <form onSubmit={handleManualTextSubmit} className="flex gap-2">
                <input
                  type="text"
                  placeholder={`Speak or type in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name} (e.g. 'नमस्ते', 'வணக்கம்', 'Hello')...`}
                  value={manualInputText}
                  onChange={(e) => setManualInputText(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-sans"
                />
                <button
                  type="submit"
                  disabled={!manualInputText.trim()}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Translate</span>
                </button>
              </form>
            </div>
          </div>

          {/* Quick Multilingual Instant Phrases */}
          <div className="pt-2">
            <div className="text-[11px] font-mono text-slate-500 mb-1.5">
              Instant Speech Simulation Buttons:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { native: 'नमस्ते', en: 'Hello' },
                { native: 'शुभ प्रभात', en: 'Good morning' },
                { native: 'வணக்கம்', en: 'Hello' },
                { native: 'நன்றி', en: 'Thank you' },
                { native: 'How are you?', en: 'How are you?' },
                { native: 'Please explain', en: 'Please explain' }
              ].map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setLiveSpokenSubtitles({ original: p.native, english: p.en, lang: 'Quick Test' });
                    handleSpokenSubmission(p.native, p.en, 'Quick Test');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 hover:text-cyan-300 font-mono transition-colors cursor-pointer"
                >
                  {p.native} &rarr; {p.en}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ================= BOTTOM SECTION: LIVE TRANSLATION DIALOGUE ================= */}
      <div className="rounded-3xl bg-[#090f1d] border border-slate-800 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-slate-200">
              Live Translation Dialogue Transcript
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500">
            {messages.length} translation events
          </span>
        </div>

        {messages.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs">
            Dialogue history is empty. Show a sign gesture or speak into the microphone to automatically start communication.
          </div>
        ) : (
          <div className="space-y-3 max-h-72 overflow-y-auto pr-2">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3.5 rounded-2xl border flex items-start justify-between gap-4 transition-all ${
                  msg.sender === 'client'
                    ? 'bg-cyan-950/20 border-cyan-500/30 ml-0 mr-8'
                    : 'bg-blue-950/20 border-blue-500/30 ml-8 mr-0'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-bold ${
                      msg.sender === 'client'
                        ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                        : 'bg-blue-950 text-blue-300 border border-blue-800'
                    }`}>
                      {msg.senderName}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {new Date(msg.timestamp).toLocaleTimeString()}
                    </span>
                    {msg.isSpoken && (
                      <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                        <Volume2 className="w-3 h-3" />
                        <span>Vocalized</span>
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-100 font-medium">
                    {msg.text}
                  </p>
                </div>

                {msg.sender === 'client' && (
                  <button
                    onClick={() => speechService.speak(msg.text)}
                    className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-400 hover:text-cyan-300 transition-colors shrink-0"
                    title="Repeat speech"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

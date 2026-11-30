import React, { useState, useRef, useEffect } from 'react';
import { 
  Mic, 
  MicOff, 
  Copy, 
  Trash2, 
  ArrowRight, 
  AlertTriangle, 
  Languages, 
  Volume2,
  VolumeX,
  Radio,
  Sparkles
} from 'lucide-react';
import { speechService } from '../services/speechService';
import { translationService, SUPPORTED_LANGUAGES } from '../services/translationService';
import { ActivePage, ConversationMessage } from '../types';

interface SpeechToTextProps {
  onNavigate: (page: ActivePage) => void;
  onAddMessage: (msg: Omit<ConversationMessage, 'id' | 'timestamp'>) => void;
  onSendToSign: (text: string) => void;
}

export const SpeechToText: React.FC<SpeechToTextProps> = ({
  onNavigate,
  onAddMessage,
  onSendToSign
}) => {
  const [selectedLanguage, setSelectedLanguage] = useState<string>('ta-IN');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [autoSpeakTranslation, setAutoSpeakTranslation] = useState<boolean>(true);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [liveTranslation, setLiveTranslation] = useState<string>('');
  const [transcriptsList, setTranscriptsList] = useState<{ original: string; english: string; lang: string }[]>([
    { original: 'வணக்கம், எப்படி இருக்கிறீர்கள்?', english: 'Hello, how are you?', lang: 'Tamil' }
  ]);
  const [manualText, setManualText] = useState<string>('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognizerRef = useRef<any>(null);
  const shouldListenRef = useRef<boolean>(false);
  const isApiSupported = speechService.isSTTAvailable();

  // Auto restart recognition when active
  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      if (recognizerRef.current) {
        try { recognizerRef.current.stop(); } catch (e) {}
      }
    };
  }, []);

  const startListeningWithLang = (langCode: string) => {
    setErrorMessage(null);
    if (recognizerRef.current) {
      try { recognizerRef.current.stop(); } catch (e) {}
    }

    const rec = speechService.createRecognizer(
      async (transcript, isFinal) => {
        setLiveTranscript(transcript);

        // Auto-detect and translate to English
        const translation = await translationService.translateToEnglish(transcript, langCode);
        setLiveTranslation(translation.englishText);

        if (isFinal && transcript.trim()) {
          commitTranscript(transcript.trim(), translation.englishText, translation.detectedLanguage);
        }
      },
      (error) => {
        if (error.includes('denied')) {
          setErrorMessage('Microphone access denied. Please click the lock icon in your browser address bar to allow microphone.');
          setIsListening(false);
          shouldListenRef.current = false;
        }
      },
      (listeningState) => {
        setIsListening(listeningState);
        // Automatically restart if user hasn't explicitly clicked stop
        if (!listeningState && shouldListenRef.current) {
          setTimeout(() => {
            if (shouldListenRef.current) {
              try { recognizerRef.current?.start(); } catch (e) {}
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
        shouldListenRef.current = true;
        setIsListening(true);
      } catch (err: any) {
        setErrorMessage('Unable to activate microphone: ' + (err.message || 'System busy'));
        setIsListening(false);
        shouldListenRef.current = false;
      }
    }
  };

  const toggleListening = () => {
    if (isListening || shouldListenRef.current) {
      shouldListenRef.current = false;
      if (recognizerRef.current) {
        try { recognizerRef.current.stop(); } catch (e) {}
      }
      setIsListening(false);
    } else {
      startListeningWithLang(selectedLanguage);
    }
  };

  const handleLanguageChange = (langCode: string) => {
    setSelectedLanguage(langCode);
    if (isListening || shouldListenRef.current) {
      startListeningWithLang(langCode);
    }
  };

  const commitTranscript = (original: string, english: string, lang: string) => {
    const cleanOriginal = original.trim();
    const cleanEnglish = english.trim() || cleanOriginal;
    if (!cleanOriginal) return;

    setTranscriptsList(prev => [{ original: cleanOriginal, english: cleanEnglish, lang }, ...prev]);
    setLiveTranscript('');
    setLiveTranslation('');

    // Audio Output: Speak the translated English text automatically if enabled
    if (autoSpeakTranslation) {
      speechService.speak(cleanEnglish, { rate: 1.0, pitch: 1.0 });
    }

    onAddMessage({
      sender: 'hearing',
      senderName: `Spoken Voice (${lang})`,
      text: lang !== 'English' ? `${cleanOriginal} -> "${cleanEnglish}"` : cleanEnglish
    });
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    const translation = await translationService.translateToEnglish(manualText, selectedLanguage);
    commitTranscript(manualText, translation.englishText, translation.detectedLanguage);
    setManualText('');
  };

  const playAudio = (text: string) => {
    speechService.speak(text, { rate: 1.0 }, true);
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const clearAllTranscripts = () => {
    setTranscriptsList([]);
    setLiveTranscript('');
    setLiveTranslation('');
  };

  const handleForwardToSign = (englishText: string) => {
    onSendToSign(englishText);
    onNavigate('text-to-sign');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Title */}
      <div className="border-b border-slate-800/80 pb-4">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-purple-950/80 border border-purple-500/30 text-purple-300 text-xs font-mono font-semibold mb-1">
          <Mic className="w-3.5 h-3.5" />
          <span>REAL-TIME VOICE ENGINE</span>
        </div>
        <h2 className="text-2xl font-bold text-white tracking-tight">
          Speech to Text & Live Audio Translation
        </h2>
        <p className="text-xs text-slate-400">
          Speak in Tamil, Hindi, Telugu, or English &bull; Instant English text translation &bull; Automatic English audio output.
        </p>
      </div>

      {/* Browser Compatibility Notice */}
      {!isApiSupported && (
        <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/40 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold text-amber-300">Browser Audio Requirement</div>
            <div className="text-xs text-amber-200/80 mt-0.5">
              Please use Google Chrome, Microsoft Edge, or a Web Speech API-compatible browser for live microphone recognition.
            </div>
          </div>
        </div>
      )}

      {/* Controls Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        {/* Language Selection */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            <Languages className="w-4 h-4 text-cyan-400" />
            <span>Spoken Language:</span>
          </div>
          <select
            value={selectedLanguage}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500 font-medium"
          >
            {SUPPORTED_LANGUAGES.map(lang => (
              <option key={lang.code} value={lang.code}>
                {lang.flag} {lang.name} ({lang.nativeName})
              </option>
            ))}
          </select>
        </div>

        {/* Audio Output Toggle */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => setAutoSpeakTranslation(prev => !prev)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
              autoSpeakTranslation 
                ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300' 
                : 'bg-slate-950 border-slate-800 text-slate-400'
            }`}
          >
            {autoSpeakTranslation ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>Auto Audio Output: {autoSpeakTranslation ? 'ON' : 'OFF'}</span>
          </button>

          {/* Main Mic Toggle Button */}
          <button
            onClick={toggleListening}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl font-bold text-xs shadow-lg transition-all ${
              isListening
                ? 'bg-rose-500 hover:bg-rose-600 text-white animate-pulse shadow-rose-500/30'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/20'
            }`}
          >
            {isListening ? (
              <>
                <Radio className="w-4 h-4 animate-spin" />
                <span>Stop Listening</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                <span>Start Continuous Listening</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error message */}
      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage(null)} className="text-rose-400 hover:text-white">&times;</button>
        </div>
      )}

      {/* Live Active Subtitle Display */}
      {(liveTranscript || isListening) && (
        <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-cyan-950/40 border border-cyan-500/30 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-300">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping"></span>
              <span>LIVE SPEECH RECOGNITION</span>
            </div>
            <span className="text-[11px] text-slate-400">
              Speak now in {SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}...
            </span>
          </div>

          <div className="space-y-2">
            <div className="text-sm text-slate-300 font-medium">
              <span className="text-slate-500 text-xs uppercase tracking-wider block font-mono">Recognized Speech:</span>
              <p className="text-white text-lg font-semibold mt-0.5 min-h-[1.75rem]">
                {liveTranscript || <span className="text-slate-500 italic">Listening for voice...</span>}
              </p>
            </div>

            {liveTranslation && (
              <div className="pt-2 border-t border-slate-800">
                <span className="text-cyan-400 text-xs uppercase tracking-wider block font-mono flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Translated English (Output):
                </span>
                <p className="text-cyan-200 text-xl font-bold mt-0.5">
                  "{liveTranslation}"
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Manual Input Form */}
      <form onSubmit={handleManualSubmit} className="flex gap-2">
        <input
          type="text"
          value={manualText}
          onChange={(e) => setManualText(e.target.value)}
          placeholder={`Type in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name} or English (e.g., வணக்கம், நன்றி)...`}
          className="flex-1 bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
        />
        <button
          type="submit"
          className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-colors"
        >
          Translate & Speak
        </button>
      </form>

      {/* Transcripts History */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-400 px-1">
          <span>Translation History ({transcriptsList.length})</span>
          {transcriptsList.length > 0 && (
            <button
              onClick={clearAllTranscripts}
              className="flex items-center gap-1 text-slate-400 hover:text-rose-400 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          {transcriptsList.map((item, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80 flex items-center justify-between gap-4 hover:border-slate-700 transition-all"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono font-medium text-cyan-300">
                    {item.lang}
                  </span>
                  <span className="text-xs text-slate-300 font-medium">{item.original}</span>
                </div>
                <div className="text-sm font-bold text-white flex items-center gap-2">
                  <ArrowRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>{item.english}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => playAudio(item.english)}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-cyan-500/20 text-slate-300 hover:text-cyan-300 transition-colors"
                  title="Speak English audio"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => copyToClipboard(item.english, idx)}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                  title="Copy translated text"
                >
                  {copiedIndex === idx ? <span className="text-emerald-400 text-[10px]">Copied</span> : <Copy className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => handleForwardToSign(item.english)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-950/60 hover:bg-cyan-900 border border-cyan-500/30 text-cyan-300 text-xs font-semibold transition-colors"
                  title="Show corresponding sign gesture"
                >
                  <span>Sign</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

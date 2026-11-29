import React, { useState, useRef } from 'react';
import { 
  Mic, 
  MicOff, 
  Copy, 
  Trash2, 
  Check, 
  ArrowRight, 
  AlertTriangle, 
  Sparkles, 
  Languages, 
  Send, 
  MessageSquare 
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
  const [selectedLanguage, setSelectedLanguage] = useState<string>('en-IN');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [liveTranslation, setLiveTranslation] = useState<string>('');
  const [transcriptsList, setTranscriptsList] = useState<{ original: string; english: string; lang: string }[]>([
    { original: 'Good morning. How is our project progressing?', english: 'Good morning. How is our project progressing?', lang: 'English' }
  ]);
  const [manualText, setManualText] = useState<string>('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognizerRef = useRef<any>(null);
  const isApiSupported = speechService.isSTTAvailable();

  const toggleListening = () => {
    setErrorMessage(null);

    if (isListening) {
      if (recognizerRef.current) {
        recognizerRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const rec = speechService.createRecognizer(
      async (transcript, isFinal) => {
        setLiveTranscript(transcript);

        // Auto-translate to English
        const translation = await translationService.translateToEnglish(transcript, selectedLanguage);
        setLiveTranslation(translation.englishText);

        if (isFinal && transcript.trim()) {
          commitTranscript(transcript.trim(), translation.englishText, translation.detectedLanguage);
        }
      },
      (error) => {
        setErrorMessage(error);
        setIsListening(false);
      },
      (listeningState) => {
        setIsListening(listeningState);
      },
      selectedLanguage
    );

    if (rec) {
      recognizerRef.current = rec;
      try {
        rec.start();
      } catch (err: any) {
        setErrorMessage('Unable to start microphone: ' + (err.message || 'Busy'));
        setIsListening(false);
      }
    }
  };

  const commitTranscript = (original: string, english: string, lang: string) => {
    const cleanOriginal = original.trim();
    const cleanEnglish = english.trim() || cleanOriginal;
    if (!cleanOriginal) return;

    setTranscriptsList(prev => [{ original: cleanOriginal, english: cleanEnglish, lang }, ...prev]);
    setLiveTranscript('');
    setLiveTranslation('');

    onAddMessage({
      sender: 'hearing',
      senderName: `Spoken Voice (${lang})`,
      text: lang !== 'English' ? `${cleanOriginal} -> [English: "${cleanEnglish}"]` : cleanEnglish
    });
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    const translation = await translationService.translateToEnglish(manualText, selectedLanguage);
    commitTranscript(manualText, translation.englishText, translation.detectedLanguage);
    setManualText('');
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
          <span>SPOKEN VOICE RECOGNITION</span>
        </div>
        <h2 className="text-2xl font-bold text-white tracking-tight">
          Speech to Text & Multilingual Translation
        </h2>
        <p className="text-xs text-slate-400">
          Speak in Hindi, Tamil, Telugu, or English &bull; Automatic translation to English &bull; Direct pipeline to Sign Language visualizer.
        </p>
      </div>

      {/* Browser Compatibility Notice */}
      {!isApiSupported && (
        <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/40 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold text-amber-300">
              Web Speech API Not Native in this Browser Engine
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Google Chrome and Microsoft Edge provide built-in SpeechRecognition. You can still use the manual text entry console below for full two-way communication testing.
            </p>
          </div>
        </div>
      )}

      {/* Main Microphone Console Card */}
      <div className="p-6 md:p-8 rounded-3xl bg-[#090f1d] border border-purple-500/30 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${
              isListening
                ? 'bg-rose-500/20 border-2 border-rose-500 text-rose-400 animate-pulse shadow-[0_0_25px_rgba(244,63,94,0.4)]'
                : 'bg-slate-900 border border-slate-800 text-slate-400'
            }`}>
              <Mic className="w-7 h-7" />
            </div>

            <div>
              <div className="text-xs font-mono text-purple-400 uppercase tracking-wider font-semibold">
                Voice Input Channel
              </div>
              <h3 className="text-xl font-bold text-white">
                {isListening ? 'Listening & Auto-Translating...' : 'Microphone Ready'}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Language Selector Dropdown */}
            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2">
              <Languages className="w-4 h-4 text-cyan-400" />
              <select
                value={selectedLanguage}
                onChange={(e) => {
                  setSelectedLanguage(e.target.value);
                  if (isListening) {
                    toggleListening(); // Restart with new language
                  }
                }}
                className="bg-transparent text-xs text-slate-200 font-mono focus:outline-none cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-slate-950">
                    {lang.flag} {lang.name} ({lang.nativeName})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={toggleListening}
              className={`px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2 transition-all cursor-pointer ${
                isListening
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-[0_0_20px_rgba(244,63,94,0.5)] animate-pulse'
                  : 'bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white shadow-[0_0_20px_rgba(168,85,247,0.3)]'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="w-4 h-4" />
                  <span>Stop Listening</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  <span>Start Listening</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Live Audio Spectrum / Translation Banner */}
        {isListening && (
          <div className="p-4 rounded-2xl bg-slate-950 border border-rose-500/40 text-rose-200 text-sm font-mono space-y-2">
            <div className="flex items-center justify-between text-xs text-rose-400">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                ACTIVE STREAM &bull; AUTO-TRANSLATING TO ENGLISH
              </span>
              <span>{SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}</span>
            </div>
            <div className="text-base text-white font-medium min-h-[30px]">
              {liveTranscript || 'Listening... Please speak in ' + SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name}
            </div>
            {liveTranslation && (
              <div className="text-sm font-bold text-cyan-300 pt-2 border-t border-slate-800 font-sans">
                &rarr; English Translation: &quot;{liveTranslation}&quot;
              </div>
            )}
          </div>
        )}

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs font-mono">
            {errorMessage}
          </div>
        )}

        {/* Manual Fallback Form */}
        <form onSubmit={handleManualSubmit} className="pt-2 border-t border-slate-800/80">
          <label className="block text-xs font-mono text-slate-400 mb-2">
            Manual Text Entry / Translation Input:
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder={`Type in ${SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name} (e.g. 'नमस्ते', 'வணக்கம்', 'Good morning')...`}
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs md:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-400 font-sans"
            />
            <button
              type="submit"
              disabled={!manualText.trim()}
              className="px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Translate</span>
            </button>
          </div>
        </form>
      </div>

      {/* Recognized Transcripts List */}
      <div className="rounded-3xl bg-[#090f1d] border border-slate-800 p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-bold text-slate-200">
              Speech Transcripts & Sign Translation Pipeline
            </h3>
          </div>

          {transcriptsList.length > 0 && (
            <button
              onClick={clearAllTranscripts}
              className="flex items-center gap-1 text-xs text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear History</span>
            </button>
          )}
        </div>

        {transcriptsList.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No transcripts recorded yet. Speak into the microphone or type above.
          </div>
        ) : (
          <div className="space-y-3">
            {transcriptsList.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
              >
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-purple-400 uppercase tracking-wider font-semibold">
                      #{transcriptsList.length - idx} &bull; {item.lang}
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 font-medium">
                    &quot;{item.original}&quot;
                  </p>
                  {item.lang !== 'English' && (
                    <div className="text-xs font-bold text-cyan-300 font-sans">
                      &rarr; English: &quot;{item.english}&quot;
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => copyToClipboard(item.english, idx)}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-1 transition-colors cursor-pointer"
                    title="Copy text"
                  >
                    {copiedIndex === idx ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => handleForwardToSign(item.english)}
                    className="px-3 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-[0_0_15px_rgba(0,242,254,0.25)] transition-all cursor-pointer"
                  >
                    <span>View in Sign Language</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

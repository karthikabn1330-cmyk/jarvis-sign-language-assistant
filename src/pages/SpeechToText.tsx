import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Mic,
  MicOff,
  Copy,
  Trash2,
  ArrowLeftRight,
  AlertTriangle,
  Languages,
  Volume2,
  VolumeX,
  Video,
  UserCheck,
} from 'lucide-react';
import { speechService, ContinuousSpeechSession, VoiceGender } from '../services/speechService';
import { translationService, SUPPORTED_LANGUAGES, TranslationOutput } from '../services/translationService';
import { ActivePage, ConversationMessage } from '../types';

interface SpeechToTextProps {
  onNavigate: (page: ActivePage) => void;
  onAddMessage: (msg: Omit<ConversationMessage, 'id' | 'timestamp'>) => void;
  onSendToSign: (text: string) => void;
}

export const SpeechToText: React.FC<SpeechToTextProps> = ({
  onNavigate,
  onAddMessage,
  onSendToSign,
}) => {
  const [sourceLanguage, setSourceLanguage] = useState<string>('ta-IN');
  const [targetLanguage, setTargetLanguage] = useState<string>('en-IN');
  const [voiceGender, setVoiceGender] = useState<VoiceGender>('female');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [autoSpeakTranslation, setAutoSpeakTranslation] = useState<boolean>(false);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [liveResult, setLiveResult] = useState<TranslationOutput | null>(null);
  const [historyList, setHistoryList] = useState<TranslationOutput[]>([]);
  const [manualText, setManualText] = useState<string>('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const sessionRef = useRef<ContinuousSpeechSession | null>(null);
  const interimTimerRef = useRef<number | null>(null);
  const targetLangRef = useRef(targetLanguage);
  targetLangRef.current = targetLanguage;
  const sourceLangRef = useRef(sourceLanguage);
  sourceLangRef.current = sourceLanguage;
  const autoSpeakRef = useRef(autoSpeakTranslation);
  autoSpeakRef.current = autoSpeakTranslation;
  const voiceGenderRef = useRef<VoiceGender>(voiceGender);
  voiceGenderRef.current = voiceGender;

  const isApiSupported = speechService.isSTTAvailable();

  useEffect(() => {
    speechService.setDefaultGender(voiceGender);
  }, [voiceGender]);

  useEffect(() => {
    return () => {
      sessionRef.current?.stop();
      sessionRef.current = null;
      if (interimTimerRef.current) clearTimeout(interimTimerRef.current);
    };
  }, []);

  const commitResult = useCallback((res: TranslationOutput) => {
    if (!res.originalText) return;
    setHistoryList(prev => [res, ...prev]);
    setLiveTranscript('');
    setLiveResult(null);

    if (autoSpeakRef.current && res.translatedText) {
      speechService.speak(
        res.translatedText,
        { lang: res.targetSpeechCode, gender: voiceGenderRef.current },
        true
      );
    }

    onAddMessage({
      sender: 'hearing',
      senderName: `${res.detectedSourceName} → ${res.targetName}`,
      text: res.translatedRomanized
        ? `${res.translatedText} (${res.translatedRomanized})`
        : res.translatedText,
    });
  }, [onAddMessage]);

  const toggleListening = () => {
    setErrorMessage(null);
    if (isListening && sessionRef.current) {
      sessionRef.current.stop();
      sessionRef.current = null;
      setIsListening(false);
      return;
    }

    const session = speechService.startContinuousSession(sourceLanguage, {
      onResult: async (transcript, isFinal) => {
        setLiveTranscript(transcript);
        if (isFinal) {
          if (interimTimerRef.current) clearTimeout(interimTimerRef.current);
          const out = await translationService.translate(transcript, sourceLangRef.current, targetLangRef.current);
          commitResult(out);
        } else {
          if (interimTimerRef.current) clearTimeout(interimTimerRef.current);
          interimTimerRef.current = window.setTimeout(async () => {
            const out = await translationService.translate(transcript, sourceLangRef.current, targetLangRef.current);
            setLiveResult(out);
          }, 220);
        }
      },
      onError: (err) => {
        setErrorMessage(err);
        setIsListening(false);
        sessionRef.current = null;
      },
      onStateChange: (listening) => {
        setIsListening(listening);
      },
    });

    if (session) {
      sessionRef.current = session;
    }
  };

  const handleSourceLanguageChange = (langCode: string) => {
    setSourceLanguage(langCode);
    if (sessionRef.current) {
      sessionRef.current.changeLanguage(langCode);
    }
  };

  const swapLanguages = () => {
    const prevSrc = sourceLanguage;
    const prevTgt = targetLanguage;
    setSourceLanguage(prevTgt);
    setTargetLanguage(prevSrc);
    if (sessionRef.current) {
      sessionRef.current.changeLanguage(prevTgt);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    const out = await translationService.translate(manualText, sourceLanguage, targetLanguage);
    commitResult(out);
    setManualText('');
  };

  const speakTranslated = (text: string, langCode: string) => {
    speechService.speak(text, { lang: langCode, gender: voiceGender }, true);
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  const handleForwardToSign = (englishMeaning: string) => {
    onSendToSign(englishMeaning);
    onNavigate('text-to-sign');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="border-b border-slate-800/80 pb-4">
        <h2 className="text-2xl font-bold text-white tracking-tight">
          Multilingual Voice &amp; Text Translator
        </h2>
        <p className="text-xs text-slate-400">
          Echo-protected speech translation across Indian &amp; global languages with English pronunciation alphabets underneath and Male/Female audio playback.
        </p>
      </div>

      {!isApiSupported && (
        <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/40 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-200">
            Live microphone speech recognition requires Google Chrome or Microsoft Edge. You can still type below to translate.
          </div>
        </div>
      )}

      {/* Language Pair + Speaker + Voice Gender Controls */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Languages className="w-4 h-4 text-cyan-400 shrink-0" />
          <select
            value={sourceLanguage}
            onChange={(e) => handleSourceLanguageChange(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-slate-100 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500 font-medium cursor-pointer"
          >
            {SUPPORTED_LANGUAGES.map(lang => (
              <option key={lang.code} value={lang.code}>
                From: {lang.name} ({lang.nativeName})
              </option>
            ))}
          </select>

          <button
            onClick={swapLanguages}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-400 transition-colors cursor-pointer"
            title="Swap languages"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <select
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-slate-100 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500 font-medium cursor-pointer"
          >
            {SUPPORTED_LANGUAGES.map(lang => (
              <option key={lang.code} value={lang.code}>
                To: {lang.name} ({lang.nativeName})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Male / Female Voice Toggle */}
          <button
            onClick={() => setVoiceGender(g => (g === 'female' ? 'male' : 'female'))}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-semibold transition-colors cursor-pointer"
            title="Switch between Female and Male translated voice"
          >
            <UserCheck className="w-4 h-4" />
            <span>{voiceGender === 'female' ? 'Female Voice' : 'Male Voice'}</span>
          </button>

          {/* Auto-Speaker Toggle (Echo-Safe: pauses mic while speaking) */}
          <button
            onClick={() => setAutoSpeakTranslation(prev => !prev)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
              autoSpeakTranslation
                ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
            title="When ON, pauses mic while speaking translation so your own speaker audio is never re-captured."
          >
            {autoSpeakTranslation ? (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            <span>{autoSpeakTranslation ? 'Auto-Speaker On' : 'Text Only'}</span>
          </button>

          <button
            onClick={toggleListening}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${
              isListening
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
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
                <span>Start Speaking</span>
              </>
            )}
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage(null)} className="text-rose-400 hover:text-white cursor-pointer">&times;</button>
        </div>
      )}

      {(liveTranscript || isListening) && (
        <div className="p-5 rounded-2xl bg-slate-900 border border-cyan-500/40 shadow-lg space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-2 text-cyan-300 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
              Listening ({SUPPORTED_LANGUAGES.find(l => l.code === sourceLanguage)?.name}) &bull; Echo Protection Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="text-[11px] text-slate-400 uppercase font-semibold">Spoken Text</div>
              <div className="text-base text-white font-semibold min-h-[1.5rem]">
                {liveTranscript || <span className="text-slate-500 italic text-sm">Speak into your microphone...</span>}
              </div>
              {liveResult?.originalRomanized && (
                <div className="text-xs text-cyan-400 font-medium">
                  {liveResult.originalRomanized}
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="text-[11px] text-emerald-400 uppercase font-semibold">
                  Translated ({SUPPORTED_LANGUAGES.find(l => l.code === targetLanguage)?.name})
                </div>
                <div className="text-base text-emerald-200 font-bold min-h-[1.5rem]">
                  {liveResult?.translatedText || <span className="text-slate-500 italic text-sm">Translating...</span>}
                </div>
                {liveResult?.translatedRomanized && (
                  <div className="text-xs text-cyan-300 font-medium">
                    {liveResult.translatedRomanized}
                  </div>
                )}
              </div>

              {liveResult?.translatedText && (
                <button
                  onClick={() => speakTranslated(liveResult.translatedText, liveResult.targetSpeechCode)}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-cyan-600 text-cyan-300 hover:text-white cursor-pointer shrink-0"
                  title={`Speak (${voiceGender} voice)`}
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleManualSubmit} className="flex gap-2">
        <input
          type="text"
          value={manualText}
          onChange={(e) => setManualText(e.target.value)}
          placeholder={`Type in ${SUPPORTED_LANGUAGES.find(l => l.code === sourceLanguage)?.name} or any language (e.g. வணக்கம், Good morning, नमस्ते)...`}
          className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
        />
        <button
          type="submit"
          className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold rounded-xl transition-colors cursor-pointer"
        >
          Translate
        </button>
      </form>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-400 px-1">
          <span>Translations ({historyList.length})</span>
          {historyList.length > 0 && (
            <button
              onClick={() => setHistoryList([])}
              className="flex items-center gap-1 text-slate-400 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {historyList.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
            Click &quot;Start Speaking&quot; or type a phrase above to see live translation with English pronunciation alphabets underneath.
          </div>
        ) : (
          <div className="space-y-2.5">
            {historyList.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div>
                    <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 mr-2">
                      {item.detectedSourceName}
                    </span>
                    <span className="text-sm text-slate-200 font-medium">{item.originalText}</span>
                    {item.originalRomanized && (
                      <div className="text-xs text-cyan-400 mt-0.5 pl-1">
                        {item.originalRomanized}
                      </div>
                    )}
                  </div>

                  <div className="pt-1.5 border-t border-slate-800/80">
                    <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/60 mr-2">
                      {item.targetName}
                    </span>
                    <span className="text-base text-white font-bold">{item.translatedText}</span>
                    {item.translatedRomanized && (
                      <div className="text-xs text-cyan-300 mt-0.5 pl-1 font-medium">
                        {item.translatedRomanized}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => speakTranslated(item.translatedText, item.targetSpeechCode)}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-cyan-600 text-cyan-300 hover:text-white transition-colors cursor-pointer"
                    title={`Speak in ${item.targetName} (${voiceGender} voice)`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => copyToClipboard(item.translatedText, idx)}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                    title="Copy text"
                  >
                    {copiedIndex === idx ? (
                      <span className="text-emerald-400 text-[10px] font-semibold">Copied</span>
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={() => handleForwardToSign(item.englishMeaning || item.translatedText)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-950/70 hover:bg-cyan-900 border border-cyan-500/30 text-cyan-300 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>3D Sign</span>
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

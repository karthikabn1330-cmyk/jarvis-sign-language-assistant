import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Trash2,
  Languages,
  Delete,
  Space,
  MessageSquare,
  UserCheck,
} from 'lucide-react';
import { CameraHandTracker } from '../components/CameraHandTracker';
import { SignAvatar3D } from '../components/SignAvatar3D';
import { signClassifier } from '../modules/signRecognition/classifier';
import { reconstructEnglishSentence } from '../modules/signRecognition/temporalRecognizer';
import { speechService, ContinuousSpeechSession, VoiceGender } from '../services/speechService';
import { translationService, SUPPORTED_LANGUAGES, TranslationOutput } from '../services/translationService';
import { HandDetectionResult, ConversationMessage } from '../types';

interface MeetingModeProps {
  messages: ConversationMessage[];
  onAddMessage: (msg: Omit<ConversationMessage, 'id' | 'timestamp'>) => void;
  onClearMessages: () => void;
}

export const MeetingMode: React.FC<MeetingModeProps> = ({
  messages,
  onAddMessage,
  onClearMessages,
}) => {
  // ================= VOICE GENDER TOGGLE =================
  const [voiceGender, setVoiceGender] = useState<VoiceGender>('female');
  const voiceGenderRef = useRef<VoiceGender>(voiceGender);
  voiceGenderRef.current = voiceGender;

  useEffect(() => {
    speechService.setDefaultGender(voiceGender);
  }, [voiceGender]);

  // ================= SIGN LANGUAGE -> SENTENCE, AUDIO & SUBTITLES =================
  const [currentRecognition, setCurrentRecognition] = useState<{
    label: string;
    confidence: number;
    isKnown: boolean;
    motionType?: string;
  }>({
    label: 'Show 1 or 2 hands',
    confidence: 0,
    isKnown: false,
  });

  const [signTokens, setSignTokens] = useState<string[]>([]);
  const [autoSpeakSign, setAutoSpeakSign] = useState<boolean>(true);
  const lastCandidateRef = useRef<string>('');
  const stableFramesRef = useRef<number>(0);
  const lastCommittedRef = useRef<{ label: string; time: number }>({ label: '', time: 0 });
  const autoSpeakSignRef = useRef(autoSpeakSign);
  autoSpeakSignRef.current = autoSpeakSign;

  const decodedSentence = reconstructEnglishSentence(signTokens);

  // ================= SPOKEN VOICE -> 3D SIGN & SUBTITLES =================
  const [sourceLanguage, setSourceLanguage] = useState<string>('ta-IN');
  const [targetLanguage, setTargetLanguage] = useState<string>('en-IN');
  const [isMicListening, setIsMicListening] = useState<boolean>(false);
  const [autoSpeakVoice, setAutoSpeakVoice] = useState<boolean>(false);
  const [liveRawTranscript, setLiveRawTranscript] = useState<string>('');
  const [liveTranslation, setLiveTranslation] = useState<TranslationOutput | null>(null);
  const [activeSignPhrase, setActiveSignPhrase] = useState<string>('What are you doing?');
  const [manualInputText, setManualInputText] = useState<string>('');
  const [speechError, setSpeechError] = useState<string | null>(null);

  const sessionRef = useRef<ContinuousSpeechSession | null>(null);
  const interimDebounceRef = useRef<number | null>(null);
  const sourceLangRef = useRef(sourceLanguage);
  sourceLangRef.current = sourceLanguage;
  const targetLangRef = useRef(targetLanguage);
  targetLangRef.current = targetLanguage;
  const autoSpeakVoiceRef = useRef(autoSpeakVoice);
  autoSpeakVoiceRef.current = autoSpeakVoice;

  useEffect(() => {
    signClassifier.loadModels();
    return () => {
      sessionRef.current?.stop();
      sessionRef.current = null;
      if (interimDebounceRef.current) clearTimeout(interimDebounceRef.current);
    };
  }, []);

  const commitDetectedSign = useCallback((label: string) => {
    const now = Date.now();
    if (lastCommittedRef.current.label === label && now - lastCommittedRef.current.time < 1800) {
      return;
    }
    lastCommittedRef.current = { label, time: now };

    setSignTokens(prev => {
      const next = [...prev, label];
      const rebuilt = reconstructEnglishSentence(next);
      if (autoSpeakSignRef.current) {
        // Speak the newly detected word or reconstructed phrase cleanly
        const toSpeak = next.length > 1 && rebuilt.split(' ').length > 1 ? label : rebuilt || label;
        speechService.speak(toSpeak, { lang: 'en-IN', gender: voiceGenderRef.current });
      }
      return next;
    });

    onAddMessage({
      sender: 'client',
      senderName: 'Sign Language',
      text: label,
      signLabel: label,
      isSpoken: autoSpeakSignRef.current,
    });
  }, [onAddMessage]);

  const handleHandsDetected = (detection: HandDetectionResult) => {
    if (detection.hands.length === 0) {
      signClassifier.classify([]); // Update temporal grace buffer
      setCurrentRecognition({ label: 'Show 1 or 2 hands', confidence: 0, isKnown: false });
      stableFramesRef.current = 0;
      lastCandidateRef.current = '';
      return;
    }

    const result = signClassifier.classify(detection.hands);
    setCurrentRecognition({
      label: result.label,
      confidence: result.confidence,
      isKnown: result.isKnown,
      motionType: result.motionType,
    });

    if (result.isKnown && result.label !== 'Unknown Sign' && !result.label.startsWith('Analyzing')) {
      // Dynamic motion signs lock faster (4 frames) since trajectory was already verified across 8+ frames
      const neededFrames = result.motionType?.includes('Motion') ? 3 : 8;
      if (lastCandidateRef.current === result.label) {
        stableFramesRef.current += 1;
        if (stableFramesRef.current === neededFrames) {
          commitDetectedSign(result.label);
        }
      } else {
        lastCandidateRef.current = result.label;
        stableFramesRef.current = 1;
      }
    } else {
      stableFramesRef.current = 0;
    }
  };

  const speakSignSentence = () => {
    if (!decodedSentence.trim()) return;
    speechService.speak(decodedSentence, { lang: 'en-IN', gender: voiceGender }, true);
  };

  const toggleMicListening = () => {
    setSpeechError(null);
    if (isMicListening && sessionRef.current) {
      sessionRef.current.stop();
      sessionRef.current = null;
      setIsMicListening(false);
      return;
    }

    const session = speechService.startContinuousSession(sourceLanguage, {
      onResult: async (transcript, isFinal) => {
        setLiveRawTranscript(transcript);
        if (isFinal) {
          if (interimDebounceRef.current) clearTimeout(interimDebounceRef.current);
          const out = await translationService.translate(transcript, sourceLangRef.current, targetLangRef.current);
          setLiveTranslation(out);
          setActiveSignPhrase(out.englishMeaning || out.translatedText);

          if (autoSpeakVoiceRef.current && out.translatedText) {
            speechService.speak(
              out.translatedText,
              { lang: out.targetSpeechCode, gender: voiceGenderRef.current },
              true
            );
          }

          onAddMessage({
            sender: 'hearing',
            senderName: `${out.detectedSourceName} → ${out.targetName}`,
            text: out.translatedRomanized
              ? `${out.translatedText} (${out.translatedRomanized})`
              : out.translatedText,
          });
        } else {
          if (interimDebounceRef.current) clearTimeout(interimDebounceRef.current);
          interimDebounceRef.current = window.setTimeout(async () => {
            const out = await translationService.translate(transcript, sourceLangRef.current, targetLangRef.current);
            setLiveTranslation(out);
          }, 260);
        }
      },
      onError: (err) => {
        setSpeechError(err);
        setIsMicListening(false);
        sessionRef.current = null;
      },
      onStateChange: (listening) => {
        setIsMicListening(listening);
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

  const handleManualTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInputText.trim()) return;
    const text = manualInputText.trim();
    setManualInputText('');
    setLiveRawTranscript(text);

    const out = await translationService.translate(text, sourceLanguage, targetLanguage);
    setLiveTranslation(out);
    setActiveSignPhrase(out.englishMeaning || out.translatedText);

    if (autoSpeakVoice && out.translatedText) {
      speechService.speak(out.translatedText, { lang: out.targetSpeechCode, gender: voiceGender }, true);
    }

    onAddMessage({
      sender: 'hearing',
      senderName: `${out.detectedSourceName} → ${out.targetName}`,
      text: out.translatedRomanized
        ? `${out.translatedText} (${out.translatedRomanized})`
        : out.translatedText,
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Live Sign &amp; Speech Bridge
          </h2>
          <p className="text-xs text-slate-400">
            Frame-by-frame motion &amp; ISL sentence detection to speech, and voice translation to 3D gloved hand simulation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Global Male / Female Voice Toggle */}
          <button
            onClick={() => setVoiceGender(g => (g === 'female' ? 'male' : 'female'))}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-semibold cursor-pointer"
            title="Switch speaker voice profile (Male / Female)"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Voice: {voiceGender === 'female' ? 'Female' : 'Male'}</span>
          </button>

          <button
            onClick={onClearMessages}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-rose-400 text-xs font-medium transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ================= LEFT: SIGN LANGUAGE -> SENTENCE & AUDIO ================= */}
        <div className="space-y-4 rounded-2xl bg-[#090f1d] border border-slate-800 p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                1. Sign Language to Sentence &amp; Audio
              </h3>

              <button
                onClick={() => setAutoSpeakSign(s => !s)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  autoSpeakSign
                    ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                {autoSpeakSign ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{autoSpeakSign ? 'Audio On' : 'Text Only'}</span>
              </button>
            </div>

            <CameraHandTracker
              onHandsDetected={handleHandsDetected}
              heightClass="h-[310px]"
              showControls={true}
              autoStart={true}
            />

            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] text-slate-400 mb-0.5">
                    Frame-Wise Detection
                    {currentRecognition.motionType && (
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/60 text-[10px]">
                        {currentRecognition.motionType}
                      </span>
                    )}
                  </div>
                  <div className="text-2xl font-bold text-cyan-300">
                    {currentRecognition.label}
                  </div>
                </div>

                {currentRecognition.isKnown && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-semibold shrink-0">
                    {currentRecognition.confidence}% Match
                  </span>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Sign Sentence Builder:</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setSignTokens(p => [...p, ' '])}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      <Space className="w-3 h-3" />
                      <span>Space</span>
                    </button>
                    <button
                      onClick={() => setSignTokens(p => p.slice(0, -1))}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] cursor-pointer"
                    >
                      <Delete className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => setSignTokens([])}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                    >
                      Clear
                    </button>
                    <button
                      onClick={speakSignSentence}
                      disabled={!decodedSentence.trim()}
                      className="px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-600 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>Speak</span>
                    </button>
                  </div>
                </div>

                {/* Sign Token Chips */}
                {signTokens.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {signTokens.filter(t => t.trim()).map((tok, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 text-[11px] font-semibold">
                        {tok}
                      </span>
                    ))}
                  </div>
                )}

                {/* Reconstructed English Sentence */}
                <div className="min-h-[2.4rem] px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-base font-semibold text-white">
                  {decodedSentence || (
                    <span className="text-slate-500 text-xs font-normal">
                      Perform gestures (e.g. Wave for Hello, Good, Morning, Thank you, What, Work)...
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================= RIGHT: SPEECH -> 3D GLOVED SIGN VIDEO + SUBTITLES ================= */}
        <div className="space-y-4 rounded-2xl bg-[#090f1d] border border-slate-800 p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">
                2. Speech to 3D Sign Video &amp; Translation
              </h3>

              <div className="flex items-center gap-1.5">
                <Languages className="w-3.5 h-3.5 text-cyan-400" />
                <select
                  value={sourceLanguage}
                  onChange={(e) => handleSourceLanguageChange(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-400 cursor-pointer"
                >
                  {SUPPORTED_LANGUAGES.map(l => (
                    <option key={l.code} value={l.code}>
                      Speak: {l.name}
                    </option>
                  ))}
                </select>
                <span className="text-slate-500 text-xs">&rarr;</span>
                <select
                  value={targetLanguage}
                  onChange={(e) => setTargetLanguage(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-400 cursor-pointer"
                >
                  {SUPPORTED_LANGUAGES.map(l => (
                    <option key={l.code} value={l.code}>
                      To: {l.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <SignAvatar3D
              text={activeSignPhrase}
              subtitleOriginal={liveTranslation?.originalText}
              subtitleRomanized={liveTranslation?.originalRomanized}
              heightClass="h-[310px]"
              autoPlay={true}
            />

            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  onClick={toggleMicListening}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isMicListening
                      ? 'bg-rose-600 hover:bg-rose-500 text-white'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                  }`}
                >
                  {isMicListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>{isMicListening ? 'Listening (Echo Protected)...' : 'Speak Now'}</span>
                </button>

                <button
                  onClick={() => setAutoSpeakVoice(s => !s)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                    autoSpeakVoice
                      ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {autoSpeakVoice ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>{autoSpeakVoice ? 'Speaker On' : 'Text Only'}</span>
                </button>
              </div>

              {speechError && (
                <div className="text-xs text-rose-400">{speechError}</div>
              )}

              {(liveRawTranscript || liveTranslation) && (
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">
                      Spoken ({liveTranslation?.detectedSourceName || 'Live'})
                    </div>
                    <div className="text-sm text-white font-medium">{liveRawTranscript}</div>
                    {liveTranslation?.originalRomanized && (
                      <div className="text-xs text-cyan-400">
                        {liveTranslation.originalRomanized}
                      </div>
                    )}
                  </div>

                  {liveTranslation && liveTranslation.translatedText && (
                    <div className="pt-2 border-t border-slate-800 flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] text-emerald-400 uppercase font-semibold">
                          Translated ({liveTranslation.targetName})
                        </div>
                        <div className="text-base font-bold text-emerald-200">
                          {liveTranslation.translatedText}
                        </div>
                        {liveTranslation.translatedRomanized && (
                          <div className="text-xs text-cyan-300">
                            {liveTranslation.translatedRomanized}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() =>
                          speechService.speak(
                            liveTranslation.translatedText,
                            { lang: liveTranslation.targetSpeechCode, gender: voiceGender },
                            true
                          )
                        }
                        className="p-2 rounded-lg bg-slate-800 hover:bg-cyan-600 text-cyan-300 hover:text-white transition-colors shrink-0 cursor-pointer"
                        title={`Read aloud (${voiceGender} voice)`}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={handleManualTextSubmit} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Or type any sentence (e.g. What kind of job you do?, Why this project is important?)..."
                  value={manualInputText}
                  onChange={(e) => setManualInputText(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  disabled={!manualInputText.trim()}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-semibold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Show</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Transcript */}
      <div className="rounded-2xl bg-[#090f1d] border border-slate-800 p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-slate-200">Conversation Transcript</h3>
          </div>
          <span className="text-xs text-slate-500">{messages.length} items</span>
        </div>

        {messages.length === 0 ? (
          <div className="p-6 text-center text-slate-500 text-xs">
            Show a hand sign or speak to start the conversation transcript.
          </div>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                  msg.sender === 'client'
                    ? 'bg-cyan-950/20 border-cyan-500/30'
                    : 'bg-blue-950/20 border-blue-500/30'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 mb-0.5">
                    <span className="font-semibold text-cyan-300">{msg.senderName}</span>
                    <span>&bull;</span>
                    <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-sm text-white font-medium">{msg.text}</p>
                </div>

                <button
                  onClick={() => speechService.speak(msg.text, { gender: voiceGender }, true)}
                  className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-400 cursor-pointer shrink-0"
                  title="Read aloud"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

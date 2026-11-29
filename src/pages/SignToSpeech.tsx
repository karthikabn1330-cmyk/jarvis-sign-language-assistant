import React, { useState, useEffect, useRef } from 'react';
import { 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  RotateCcw, 
  Square, 
  Sliders, 
  CheckCircle, 
  Clock,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { CameraHandTracker } from '../components/CameraHandTracker';
import { signClassifier } from '../modules/signRecognition/classifier';
import { speechService } from '../services/speechService';
import { HandDetectionResult, ConversationMessage } from '../types';

interface SignToSpeechProps {
  onAddMessage: (msg: Omit<ConversationMessage, 'id' | 'timestamp'>) => void;
}

export const SignToSpeech: React.FC<SignToSpeechProps> = ({ onAddMessage }) => {
  const [currentSign, setCurrentSign] = useState<string>('Awaiting Hand Sign...');
  const [confidence, setConfidence] = useState<number>(0);
  const [isKnown, setIsKnown] = useState<boolean>(false);
  const [lastAnnouncedSign, setLastAnnouncedSign] = useState<string>('');
  
  // Audio Controls State
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [speechPitch, setSpeechPitch] = useState<number>(1.0);
  const [cooldownTime, setCooldownTime] = useState<number>(3); // 3 seconds cooldown
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [autoAnnounce, setAutoAnnounce] = useState<boolean>(true);

  const lastSpokenTimestampRef = useRef<number>(0);
  const candidateSignRef = useRef<string>('');
  const candidateCountRef = useRef<number>(0);

  const handleHandsDetected = (detection: HandDetectionResult) => {
    if (detection.hands.length === 0) {
      setCurrentSign('No hands detected');
      setConfidence(0);
      setIsKnown(false);
      candidateCountRef.current = 0;
      return;
    }

    const res = signClassifier.classify(detection.hands);
    setCurrentSign(res.label);
    setConfidence(res.confidence);
    setIsKnown(res.isKnown);

    if (res.isKnown && res.label !== 'Unknown Sign') {
      if (candidateSignRef.current === res.label) {
        candidateCountRef.current += 1;
        // Require 8 consecutive matching frames (~250ms) to lock
        if (candidateCountRef.current >= 8) {
          triggerSpeechOutput(res.label);
        }
      } else {
        candidateSignRef.current = res.label;
        candidateCountRef.current = 1;
      }
    } else {
      candidateCountRef.current = 0;
    }
  };

  const triggerSpeechOutput = (label: string, force: boolean = false) => {
    const now = Date.now();
    const cooldownMs = cooldownTime * 1000;

    if (!force && label === lastAnnouncedSign && (now - lastSpokenTimestampRef.current) < cooldownMs) {
      // Cooldown in effect to prevent spam
      return;
    }

    if (!autoAnnounce && !force) {
      return;
    }

    lastSpokenTimestampRef.current = now;
    setLastAnnouncedSign(label);

    speechService.speak(label, { rate: speechRate, pitch: speechPitch }, force);

    onAddMessage({
      sender: 'client',
      senderName: 'Sign-to-Speech Core',
      text: label,
      signLabel: label,
      isSpoken: true
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Title */}
      <div className="border-b border-slate-800/80 pb-4">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-semibold mb-1">
          <Volume2 className="w-3.5 h-3.5" />
          <span>COMMUNICATION FLOW 1</span>
        </div>
        <h2 className="text-2xl font-bold text-white tracking-tight">
          Sign Language to Speech Synthesis
        </h2>
        <p className="text-xs text-slate-400">
          Continuous camera gesture stream &bull; Hand landmark extraction &bull; Classifier inference &bull; Audio vocalization.
        </p>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Camera Feed (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <CameraHandTracker
            onHandsDetected={handleHandsDetected}
            heightClass="h-[380px]"
            showControls={true}
          />

          {/* Real-time Recognition Banner */}
          <div className="p-5 rounded-2xl bg-[#090f1d] border border-emerald-500/30 shadow-xl flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-slate-400 mb-1">
                Detected Sign Pose:
              </div>
              <div className="text-2xl md:text-3xl font-black text-emerald-300 font-mono">
                {currentSign}
              </div>
            </div>

            <div className="text-right">
              <span className={`text-xs font-mono px-2.5 py-1 rounded-lg font-bold ${
                isKnown 
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-600' 
                  : 'bg-slate-800 text-slate-400'
              }`}>
                {isKnown ? `${confidence}% CONFIDENCE` : 'UNRECOGNIZED'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Speech Controller & Vocalizer Engine (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Active Voice Output Box */}
          <div className="p-5 rounded-2xl bg-[#090f1d] border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-emerald-400" />
                <span>Vocalizer Execution Core</span>
              </h3>
              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoAnnounce}
                  onChange={(e) => setAutoAnnounce(e.target.checked)}
                  className="rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-0"
                />
                <span className="font-mono text-[11px]">Auto Announce</span>
              </label>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80">
              <div className="text-[11px] font-mono text-slate-500 mb-1">
                Last Spoken English Word:
              </div>
              <div className="text-lg font-bold text-slate-100 font-mono">
                {lastAnnouncedSign ? `&quot;${lastAnnouncedSign}&quot;` : 'Awaiting first sign speech...'}
              </div>
            </div>

            {/* Manual Speech Action Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => triggerSpeechOutput(currentSign, true)}
                disabled={!isKnown}
                className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Speak Result</span>
              </button>
              <button
                onClick={() => speechService.repeat()}
                disabled={!lastAnnouncedSign}
                className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                <span>Repeat Speech</span>
              </button>
            </div>

            {/* Synthesizer Playback Controls: Pause, Resume, Stop */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
              <span className="text-[11px] font-mono text-slate-500">Audio Controls:</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    speechService.pause();
                    setIsPaused(true);
                  }}
                  className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs flex items-center gap-1"
                  title="Pause speech"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </button>
                <button
                  onClick={() => {
                    speechService.resume();
                    setIsPaused(false);
                  }}
                  className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs flex items-center gap-1"
                  title="Resume speech"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Resume</span>
                </button>
                <button
                  onClick={() => {
                    speechService.stop();
                    setIsPaused(false);
                  }}
                  className="p-2 rounded-lg bg-rose-950/40 hover:bg-rose-900/40 border border-rose-800/40 text-rose-300 text-xs flex items-center gap-1"
                  title="Stop speech"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </button>
              </div>
            </div>
          </div>

          {/* Voice Tuning Parameters */}
          <div className="p-5 rounded-2xl bg-[#090f1d] border border-slate-800 shadow-xl space-y-4">
            <h3 className="text-xs font-bold font-mono tracking-wider text-slate-300 uppercase flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <span>Voice Synthesis Parameters</span>
            </h3>

            {/* Rate Slider */}
            <div>
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                <span>Speed / Rate:</span>
                <span className="text-emerald-400 font-bold">{speechRate}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={speechRate}
                onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </div>

            {/* Pitch Slider */}
            <div>
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                <span>Voice Pitch:</span>
                <span className="text-emerald-400 font-bold">{speechPitch}</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="1.5"
                step="0.1"
                value={speechPitch}
                onChange={(e) => setSpeechPitch(parseFloat(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </div>

            {/* Anti-spam Cooldown */}
            <div>
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                <span>Anti-Spam Cooldown:</span>
                <span className="text-emerald-400 font-bold">{cooldownTime}s</span>
              </div>
              <input
                type="range"
                min="1"
                max="8"
                step="0.5"
                value={cooldownTime}
                onChange={(e) => setCooldownTime(parseFloat(e.target.value))}
                className="w-full accent-emerald-400"
              />
              <p className="text-[10px] text-slate-500 font-mono mt-1">
                Prevents repeated announcement while holding the same static gesture.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

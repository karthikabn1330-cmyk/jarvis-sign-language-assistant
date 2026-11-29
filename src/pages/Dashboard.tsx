import React from 'react';
import { 
  Users, 
  Scan, 
  Volume2, 
  Mic, 
  Video, 
  BookOpen, 
  Info, 
  ArrowRight, 
  ShieldCheck, 
  Cpu, 
  CheckCircle2, 
  Clock, 
  Sparkles,
  Bot
} from 'lucide-react';
import { ActivePage, AppDeviceStatus, ConversationMessage } from '../types';

interface DashboardProps {
  deviceStatus: AppDeviceStatus;
  onNavigate: (page: ActivePage) => void;
  recentMessages: ConversationMessage[];
  onClearHistory: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  deviceStatus,
  onNavigate,
  recentMessages,
  onClearHistory
}) => {
  const quickCards = [
    {
      page: 'meeting' as ActivePage,
      title: 'Direct Live Translation Screen',
      desc: 'Autonomous two-way communication bridge between Sign Language and Spoken Voice with automated real-time translation.',
      icon: <Users className="w-6 h-6 text-cyan-400" />,
      badge: 'Main Feature',
      highlight: true
    },
    {
      page: 'recognition' as ActivePage,
      title: 'Live Sign Recognition & Training',
      desc: 'Interactive visual pipeline with MediaPipe 21-hand landmark extraction, training sample collector, and KNN classifier.',
      icon: <Scan className="w-6 h-6 text-blue-400" />,
      badge: 'Computer Vision'
    },
    {
      page: 'sign-to-speech' as ActivePage,
      title: 'Sign to Speech Module',
      desc: 'Continuous real-time gesture-to-speech pipeline with audio playback controls, rate tuning, and spam cooldown.',
      icon: <Volume2 className="w-6 h-6 text-emerald-400" />,
      badge: 'Flow 1'
    },
    {
      page: 'speech-to-text' as ActivePage,
      title: 'Speech to Text & Translation',
      desc: 'Multilingual speech transcription (Hindi, Tamil, English) with instant automatic translation into English and Sign Language.',
      icon: <Mic className="w-6 h-6 text-purple-400" />,
      badge: 'Flow 2'
    },
    {
      page: 'text-to-sign' as ActivePage,
      title: 'Text to Sign Language',
      desc: 'Natural language phrase search mapped to verified Indian Sign Language dictionary entries and video references.',
      icon: <Video className="w-6 h-6 text-sky-400" />,
      badge: 'ISL Video'
    },
    {
      page: 'dictionary' as ActivePage,
      title: 'ISL Dictionary & Categories',
      desc: 'Browse, search, and add local sign phrases categorized across Greetings, Business, Meetings, and Professional syntax.',
      icon: <BookOpen className="w-6 h-6 text-amber-400" />,
      badge: 'Reference'
    }
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Hero Welcome Banner */}
      <div className="relative rounded-3xl bg-gradient-to-r from-[#0c1527] via-[#091122] to-[#080d1a] border border-cyan-500/20 p-6 md:p-10 overflow-hidden shadow-2xl">
        {/* Futuristic background glow */}
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-1/3 -mb-12 w-64 h-64 bg-blue-600/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Two-Way AI Translation Platform</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white mb-3">
              JARVIS <span className="text-cyan-400 font-light">| Communication Assistant</span>
            </h1>
            <p className="text-slate-300 text-sm md:text-base leading-relaxed mb-4">
              &quot;Breaking Communication Barriers Through Intelligent Technology.&quot;
            </p>
            <p className="text-slate-400 text-xs md:text-sm leading-relaxed">
              Empowering seamless, bidirectional communication between Sign Language and Spoken Voice. Real-time dual-hand landmark tracking, browser-native machine learning classification, and synchronized multilingual speech translation.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
            <button
              onClick={() => onNavigate('meeting')}
              className="flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-600 hover:from-cyan-300 hover:to-blue-500 text-slate-950 font-bold text-sm shadow-[0_0_25px_rgba(0,242,254,0.4)] transition-all cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Open Live Translation</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('about')}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-all cursor-pointer"
            >
              <Info className="w-4 h-4 text-cyan-400" />
              <span>System Architecture & Deployment</span>
            </button>
          </div>
        </div>
      </div>

      {/* Real Hardware & Subsystem Status HUD */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            <span>Subsystem Diagnostic Telemetry</span>
          </h3>
          <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            ALL ENGINE CORES ONLINE
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Camera Card */}
          <div className="p-4 rounded-2xl bg-[#090f1d] border border-slate-800/80 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400">Webcam Optical Core</span>
              <Video className={`w-4 h-4 ${deviceStatus.cameraActive ? 'text-emerald-400' : 'text-slate-500'}`} />
            </div>
            <div className="text-lg font-bold font-mono text-slate-100 mb-1">
              {deviceStatus.cameraActive ? 'ACTIVE FEED' : 'STANDBY'}
            </div>
            <p className="text-[11px] text-slate-500 font-mono">
              640x480 RGB Video Stream
            </p>
          </div>

          {/* Hand CV Card */}
          <div className="p-4 rounded-2xl bg-[#090f1d] border border-slate-800/80 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400">MediaPipe Vision</span>
              <Scan className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-lg font-bold font-mono text-cyan-300 mb-1">
              {deviceStatus.handsDetectedCount > 0 ? `${deviceStatus.handsDetectedCount} Hand(s) Locked` : 'Awaiting Pose'}
            </div>
            <p className="text-[11px] text-slate-500 font-mono">
              21 3D Landmarks / Hand
            </p>
          </div>

          {/* Speech Recognition Card */}
          <div className="p-4 rounded-2xl bg-[#090f1d] border border-slate-800/80 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400">Audio Microphone</span>
              <Mic className={`w-4 h-4 ${deviceStatus.micActive ? 'text-rose-400' : 'text-slate-500'}`} />
            </div>
            <div className="text-lg font-bold font-mono text-slate-100 mb-1">
              {deviceStatus.micActive ? 'LISTENING' : 'READY'}
            </div>
            <p className="text-[11px] text-slate-500 font-mono">
              Web Speech API (en-US)
            </p>
          </div>

          {/* Speech Synthesis Card */}
          <div className="p-4 rounded-2xl bg-[#090f1d] border border-slate-800/80 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400">Speech Output Engine</span>
              <Volume2 className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-lg font-bold font-mono text-slate-100 mb-1">
              SYNTHESIS ACTIVE
            </div>
            <p className="text-[11px] text-slate-500 font-mono">
              Rate: 1.0x • Pitch: 1.0
            </p>
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div>
        <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold mb-4">
          Quick Access Application Modules
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickCards.map((card) => (
            <div
              key={card.page}
              onClick={() => onNavigate(card.page)}
              className={`p-6 rounded-2xl border transition-all duration-300 cursor-pointer flex flex-col justify-between group ${
                card.highlight
                  ? 'bg-gradient-to-br from-[#0c1833] via-[#091122] to-[#080d1a] border-cyan-500/40 hover:border-cyan-400 shadow-[0_0_20px_rgba(0,242,254,0.15)] hover:shadow-[0_0_30px_rgba(0,242,254,0.25)]'
                  : 'bg-[#090f1d] hover:bg-[#0d1629] border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 group-hover:scale-105 transition-transform">
                    {card.icon}
                  </div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                    {card.badge}
                  </span>
                </div>
                <h4 className="text-base font-bold text-slate-100 mb-2 group-hover:text-cyan-300 transition-colors">
                  {card.title}
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed mb-4">
                  {card.desc}
                </p>
              </div>

              <div className="flex items-center gap-1 text-xs font-semibold text-cyan-400 group-hover:translate-x-1 transition-transform">
                <span>Launch Module</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity Log */}
      <div className="rounded-2xl bg-[#090f1d] border border-slate-800/80 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-slate-200">
              Recent Communication Activity
            </h3>
          </div>
          {recentMessages.length > 0 && (
            <button
              onClick={onClearHistory}
              className="text-xs text-slate-400 hover:text-rose-400 transition-colors"
            >
              Clear Log
            </button>
          )}
        </div>

        {recentMessages.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-xs">
            No recent communication sessions yet. Start a conversation in Meeting Mode or Live Recognition.
          </div>
        ) : (
          <div className="space-y-3">
            {recentMessages.slice(-5).reverse().map((msg) => (
              <div
                key={msg.id}
                className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-start justify-between gap-4"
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
                  </div>
                  <p className="text-sm text-slate-200 font-medium">
                    {msg.text}
                  </p>
                  {msg.signLabel && (
                    <span className="text-[11px] font-mono text-cyan-400 mt-1 inline-block">
                      Sign Recognized: [{msg.signLabel}]
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

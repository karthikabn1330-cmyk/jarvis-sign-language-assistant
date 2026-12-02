import React from 'react';
import {
  Users,
  Languages,
  Video,
  Scan,
  BookOpen,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import { ActivePage, AppDeviceStatus, ConversationMessage } from '../types';

interface DashboardProps {
  deviceStatus: AppDeviceStatus;
  onNavigate: (page: ActivePage) => void;
  recentMessages: ConversationMessage[];
  onClearHistory: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onNavigate,
  recentMessages,
  onClearHistory,
}) => {
  const coreModules = [
    {
      page: 'meeting' as ActivePage,
      title: 'Live Sign & Speech Bridge',
      desc: 'Detect 1-hand and 2-hand Indian Sign Language into live subtitles & audio, and convert spoken speech into 3D sign simulation video.',
      icon: <Users className="w-6 h-6 text-cyan-400" />,
      highlight: true,
    },
    {
      page: 'speech-to-text' as ActivePage,
      title: 'Multilingual Voice Translator',
      desc: 'Translate live speech between Tamil, Hindi, Telugu, English & more — with English pronunciation alphabets shown underneath and speaker playback.',
      icon: <Languages className="w-6 h-6 text-emerald-400" />,
    },
    {
      page: 'text-to-sign' as ActivePage,
      title: '3D Sign Language Video',
      desc: 'Type or speak any sentence like "Good morning" or "What are you doing?" and watch it signed in 3D with synchronized subtitles.',
      icon: <Video className="w-6 h-6 text-sky-400" />,
    },
    {
      page: 'recognition' as ActivePage,
      title: 'Train Custom Signs / Videos',
      desc: 'Test the 35-class ISL neural model live, record custom 1-hand or 2-hand signs from webcam, or upload sign language videos.',
      icon: <Scan className="w-6 h-6 text-purple-400" />,
    },
    {
      page: 'dictionary' as ActivePage,
      title: 'ISL Sign Dictionary',
      desc: 'Browse alphabets (A–Z), numbers (0–9), greetings, and daily phrases with descriptions and instant 3D preview.',
      icon: <BookOpen className="w-6 h-6 text-amber-400" />,
    },
  ];

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Clean Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#0c1527] via-[#091122] to-[#080d1a] border border-cyan-500/20 p-6 md:p-10 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white">
              JARVIS <span className="text-cyan-400 font-light">| Sign Language &amp; Voice Assistant</span>
            </h1>
            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
              Real-time two-hand and one-hand Indian Sign Language translation, 3D sign simulation videos with subtitles, and instant multilingual speech translation.
            </p>
          </div>

          <button
            onClick={() => onNavigate('meeting')}
            className="self-start md:self-auto flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm shadow-lg shadow-cyan-500/20 transition-all cursor-pointer shrink-0"
          >
            <Users className="w-4 h-4" />
            <span>Open Live Translator</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Core Tools Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {coreModules.map((card) => (
          <div
            key={card.page}
            onClick={() => onNavigate(card.page)}
            className={`p-6 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between group ${
              card.highlight
                ? 'bg-gradient-to-br from-[#0c1833] to-[#091122] border-cyan-500/40 hover:border-cyan-400'
                : 'bg-[#090f1d] hover:bg-[#0d1629] border-slate-800 hover:border-slate-700'
            }`}
          >
            <div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 w-fit mb-4 group-hover:scale-105 transition-transform">
                {card.icon}
              </div>
              <h4 className="text-base font-bold text-slate-100 mb-2 group-hover:text-cyan-300 transition-colors">
                {card.title}
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                {card.desc}
              </p>
            </div>

            <div className="flex items-center gap-1 text-xs font-semibold text-cyan-400 group-hover:translate-x-1 transition-transform">
              <span>Open</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      {recentMessages.length > 0 && (
        <div className="rounded-2xl bg-[#090f1d] border border-slate-800/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-200">Recent Translations</h3>
            <button
              onClick={onClearHistory}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {recentMessages.slice(-6).reverse().map((m) => (
              <div key={m.id} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs flex justify-between gap-2">
                <div>
                  <span className="text-cyan-400 font-semibold mr-2">{m.senderName}:</span>
                  <span className="text-slate-200">{m.text}</span>
                </div>
                <span className="text-slate-500 shrink-0">{new Date(m.timestamp).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

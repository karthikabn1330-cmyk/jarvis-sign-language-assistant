import React from 'react';
import { Sparkles, Users, Languages, Video, Scan, BookOpen } from 'lucide-react';
import { ActivePage } from '../types';

interface NavbarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activePage, onNavigate }) => {
  const quickTabs: { id: ActivePage; label: string; icon: React.ReactNode }[] = [
    { id: 'meeting', label: 'Live Bridge', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'speech-to-text', label: 'Translator', icon: <Languages className="w-3.5 h-3.5" /> },
    { id: 'text-to-sign', label: '3D Sign Video', icon: <Video className="w-3.5 h-3.5" /> },
    { id: 'recognition', label: 'Train Signs', icon: <Scan className="w-3.5 h-3.5" /> },
    { id: 'dictionary', label: 'Dictionary', icon: <BookOpen className="w-3.5 h-3.5" /> },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#070b14]/95 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand & Logo */}
        <div
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-3 cursor-pointer group select-none shrink-0"
        >
          <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 via-blue-600/10 to-indigo-900/30 border border-cyan-500/40 flex items-center justify-center group-hover:border-cyan-400 transition-all">
            <svg className="w-5 h-5 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 19 8.5 19 15.5 12 22 5 15.5 5 8.5 12 2" />
              <line x1="12" y1="2" x2="12" y2="22" />
              <circle cx="12" cy="12" r="3" fill="#00f2fe" fillOpacity="0.4" />
            </svg>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold tracking-wider text-lg bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500 bg-clip-text text-transparent">
                JARVIS
              </span>
              <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-800/80 text-cyan-300 font-semibold">
                ISL Assistant
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Indian Sign Language &amp; Multilingual Communication
            </p>
          </div>
        </div>

        {/* Clean Mobile & Tablet Navigation Pills */}
        <nav className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar">
          {quickTabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => onNavigate(tab.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                activePage === tab.id
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Primary Action Button */}
        <button
          onClick={() => onNavigate('meeting')}
          className={`hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-xs transition-all shrink-0 cursor-pointer ${
            activePage === 'meeting'
              ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/20'
              : 'bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Open Live Translator</span>
        </button>
      </div>
    </header>
  );
};

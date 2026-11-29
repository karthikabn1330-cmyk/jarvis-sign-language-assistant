import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Scan, 
  Volume2, 
  Mic, 
  Video, 
  BookOpen, 
  Info,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { ActivePage } from '../types';

interface SidebarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activePage, onNavigate }) => {
  const navItems: { id: ActivePage; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'meeting', label: 'Live Translation', icon: <Users className="w-5 h-5" />, badge: 'Core' },
    { id: 'recognition', label: 'Live Recognition', icon: <Scan className="w-5 h-5" /> },
    { id: 'sign-to-speech', label: 'Sign to Speech', icon: <Volume2 className="w-5 h-5" /> },
    { id: 'speech-to-text', label: 'Speech to Text', icon: <Mic className="w-5 h-5" /> },
    { id: 'text-to-sign', label: 'Text to Sign', icon: <Video className="w-5 h-5" /> },
    { id: 'dictionary', label: 'ISL Dictionary', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'about', label: 'About Project', icon: <Info className="w-5 h-5" /> },
  ];

  return (
    <aside className="w-64 shrink-0 bg-[#070b14]/95 border-r border-slate-800/80 p-4 flex flex-col justify-between hidden lg:flex min-h-[calc(100vh-65px)]">
      <div>
        <div className="px-3 py-2 text-xs font-mono font-semibold text-cyan-400 uppercase tracking-wider mb-2">
          Navigation Modules
        </div>
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 to-blue-600/10 text-cyan-300 border border-cyan-500/30 shadow-[0_0_15px_rgba(0,242,254,0.15)] font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`${isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-cyan-400'} transition-colors`}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  {item.badge && (
                    <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-700/60 text-cyan-300">
                      {item.badge}
                    </span>
                  )}
                  {isActive && <ChevronRight className="w-4 h-4 text-cyan-400" />}
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* System Status Card at bottom of sidebar */}
      <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs">
        <div className="flex items-center gap-2 text-cyan-400 font-semibold mb-1">
          <Sparkles className="w-4 h-4" />
          <span>Real-Time Assistant</span>
        </div>
        <p className="text-slate-400 text-[11px] leading-relaxed mb-2">
          Intelligent Dual-Hand Computer Vision & Multilingual Speech Translation.
        </p>
        <div className="pt-2 border-t border-slate-800 flex items-center justify-between font-mono text-[10px] text-slate-500">
          <span>ENGINE STATUS</span>
          <span className="text-emerald-400">ONLINE</span>
        </div>
      </div>
    </aside>
  );
};

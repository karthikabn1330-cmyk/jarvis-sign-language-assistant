import React from 'react';
import {
  LayoutDashboard,
  Users,
  Scan,
  Languages,
  Video,
  BookOpen,
  ChevronRight,
  Hand,
} from 'lucide-react';
import { ActivePage } from '../types';

interface SidebarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activePage, onNavigate }) => {
  const navItems: { id: ActivePage; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'dashboard', label: 'Home', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'meeting', label: 'Live Translation', icon: <Users className="w-4 h-4" />, badge: 'Main' },
    { id: 'speech-to-text', label: 'Voice Translator', icon: <Languages className="w-4 h-4" /> },
    { id: 'text-to-sign', label: '3D Sign Video', icon: <Video className="w-4 h-4" /> },
    { id: 'recognition', label: 'Train Custom Signs', icon: <Scan className="w-4 h-4" /> },
    { id: 'dictionary', label: 'ISL Dictionary', icon: <BookOpen className="w-4 h-4" /> },
  ];

  return (
    <aside className="w-60 shrink-0 bg-[#070b14]/95 border-r border-slate-800/80 p-4 flex flex-col justify-between hidden lg:flex min-h-[calc(100vh-65px)]">
      <div>
        <div className="px-3 py-2 text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
          Workspace
        </div>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all group cursor-pointer ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-semibold'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/70 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-cyan-400'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  {item.badge && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-700/60 text-cyan-300">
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

      {/* Simple Honest Model Summary */}
      <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs space-y-1.5">
        <div className="flex items-center gap-2 text-cyan-400 font-semibold">
          <Hand className="w-4 h-4" />
          <span>ISL 2-Hand Neural Model</span>
        </div>
        <p className="text-slate-400 text-[11px] leading-relaxed">
          Supports both 1-hand and 2-hand Indian Sign Language (A–Z, 1–9) plus custom trained words.
        </p>
      </div>
    </aside>
  );
};

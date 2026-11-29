import React from 'react';
import { Shield, Radio, Mic, Video, Volume2, Sparkles, Activity } from 'lucide-react';
import { AppDeviceStatus, ActivePage } from '../types';

interface NavbarProps {
  deviceStatus: AppDeviceStatus;
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ deviceStatus, activePage, onNavigate }) => {
  return (
    <header className="sticky top-0 z-50 bg-[#070b14]/90 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand & Logo */}
        <div 
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-3 cursor-pointer group select-none"
        >
          {/* Futuristic Arc-Reactor / Hand SVG Emblem */}
          <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 via-blue-600/10 to-indigo-900/30 border border-cyan-500/40 flex items-center justify-center shadow-[0_0_15px_rgba(0,242,254,0.25)] group-hover:border-cyan-400 group-hover:shadow-[0_0_20px_rgba(0,242,254,0.4)] transition-all">
            <svg className="w-6 h-6 text-cyan-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 19 8.5 19 15.5 12 22 5 15.5 5 8.5 12 2" />
              <line x1="12" y1="2" x2="12" y2="22" />
              <circle cx="12" cy="12" r="3" fill="#00f2fe" fillOpacity="0.4" />
            </svg>
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold tracking-wider text-xl bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500 bg-clip-text text-transparent">
                JARVIS
              </span>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-cyan-950/80 border border-cyan-800 text-cyan-400 font-semibold tracking-wider">
                AI ASSISTANT
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium tracking-wider uppercase">
              AI Sign Language Communication Assistant
            </p>
          </div>
        </div>

        {/* Live Hardware Status Indicators */}
        <div className="hidden md:flex items-center gap-3">
          {/* Camera Status */}
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
            deviceStatus.cameraActive 
              ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.15)]' 
              : 'bg-slate-900/60 border-slate-800 text-slate-400'
          }`}>
            <Video className={`w-3.5 h-3.5 ${deviceStatus.cameraActive ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`} />
            <span>CAM: {deviceStatus.cameraActive ? 'ACTIVE' : 'STANDBY'}</span>
          </div>

          {/* Hands Detected Status */}
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
            deviceStatus.handsDetectedCount > 0 
              ? 'bg-cyan-950/40 border-cyan-500/50 text-cyan-300 shadow-[0_0_10px_rgba(0,242,254,0.15)]' 
              : 'bg-slate-900/60 border-slate-800 text-slate-400'
          }`}>
            <Activity className={`w-3.5 h-3.5 ${deviceStatus.handsDetectedCount > 0 ? 'text-cyan-400' : 'text-slate-500'}`} />
            <span>
              HANDS: {deviceStatus.handsDetectedCount}
              {deviceStatus.handsDetectedCount > 0 && ` (${deviceStatus.leftHandActive ? 'L' : ''}${deviceStatus.leftHandActive && deviceStatus.rightHandActive ? '+' : ''}${deviceStatus.rightHandActive ? 'R' : ''})`}
            </span>
          </div>

          {/* Microphone Status */}
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
            deviceStatus.micActive 
              ? 'bg-rose-950/40 border-rose-500/50 text-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.2)]' 
              : 'bg-slate-900/60 border-slate-800 text-slate-400'
          }`}>
            <Mic className={`w-3.5 h-3.5 ${deviceStatus.micActive ? 'text-rose-400 animate-pulse' : 'text-slate-500'}`} />
            <span>MIC: {deviceStatus.micActive ? 'LISTENING' : 'OFF'}</span>
          </div>

          {/* TTS Speech Engine Status */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border bg-slate-900/60 border-slate-800 text-xs font-mono text-slate-300">
            <Volume2 className="w-3.5 h-3.5 text-blue-400" />
            <span>TTS: READY</span>
          </div>
        </div>

        {/* Meeting Mode Quick CTA */}
        <button
          onClick={() => onNavigate('meeting')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-all duration-300 ${
            activePage === 'meeting'
              ? 'bg-cyan-500 text-slate-950 font-semibold shadow-[0_0_20px_rgba(0,242,254,0.5)]'
              : 'bg-gradient-to-r from-cyan-500/20 to-blue-600/20 hover:from-cyan-500/30 hover:to-blue-600/30 border border-cyan-500/40 text-cyan-300 hover:text-white shadow-[0_0_15px_rgba(0,242,254,0.2)]'
          }`}
        >
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>Live Translation</span>
        </button>
      </div>
    </header>
  );
};

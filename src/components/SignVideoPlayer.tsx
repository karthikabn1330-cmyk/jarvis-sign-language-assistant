import React, { useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Video, Info, Sparkles, Sun, Moon, Volume2 } from 'lucide-react';
import { DictionaryEntry } from '../types';

interface SignVideoPlayerProps {
  entry: DictionaryEntry | null;
  heightClass?: string;
}

export const SignVideoPlayer: React.FC<SignVideoPlayerProps> = ({
  entry,
  heightClass = 'h-[360px]'
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [videoError, setVideoError] = useState<boolean>(false);
  // Default to the requested aesthetic elegant light studio theme
  const [isLightTheme, setIsLightTheme] = useState<boolean>(true);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const restartVideo = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = 0;
    videoRef.current.play();
    setIsPlaying(true);
  };

  if (!entry) {
    return (
      <div className={`relative rounded-3xl ${isLightTheme ? 'bg-gradient-to-b from-slate-50 to-slate-100 border-slate-200 text-slate-800' : 'bg-[#090e1a] border-slate-800 text-slate-300'} border flex flex-col items-center justify-center p-6 text-center shadow-lg transition-all ${heightClass}`}>
        <div className={`w-16 h-16 rounded-2xl ${isLightTheme ? 'bg-white shadow-sm border border-slate-200 text-cyan-600' : 'bg-slate-900 border border-slate-800 text-slate-500'} flex items-center justify-center mb-3`}>
          <Video className="w-8 h-8" />
        </div>
        <h4 className="text-sm font-bold tracking-tight mb-1">
          Sign Language Video Output
        </h4>
        <p className={`text-xs ${isLightTheme ? 'text-slate-500' : 'text-slate-400'} max-w-sm`}>
          Speak in any language or select a phrase to view the sign gesture playback.
        </p>
      </div>
    );
  }

  const hasWorkingMedia = entry.isVerifiedAvailable && entry.videoUrl && !videoError;

  return (
    <div className={`relative rounded-3xl ${
      isLightTheme 
        ? 'bg-gradient-to-b from-white via-slate-50/80 to-slate-100/90 border-slate-200/90 text-slate-800 shadow-[0_10px_35px_rgba(0,0,0,0.06)]' 
        : 'bg-[#090e1a] border-slate-800 text-slate-100 shadow-2xl'
    } border overflow-hidden flex flex-col transition-all duration-300`}>
      
      {/* Video Viewport / Studio Screen */}
      <div className={`relative w-full ${heightClass} ${
        isLightTheme ? 'bg-gradient-to-br from-slate-100 via-white to-sky-50/40' : 'bg-slate-950'
      } flex items-center justify-center overflow-hidden transition-colors`}>
        
        {hasWorkingMedia ? (
          <>
            <video
              ref={videoRef}
              src={entry.videoUrl}
              playsInline
              loop
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onError={() => setVideoError(true)}
              className="w-full h-full object-contain"
            />
            {/* Play/Pause Button on Hover */}
            <div className="absolute inset-0 bg-slate-950/15 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
              <button
                onClick={togglePlay}
                className="w-14 h-14 rounded-full bg-cyan-500 text-slate-950 flex items-center justify-center shadow-xl hover:scale-110 transition-transform cursor-pointer"
              >
                {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
              </button>
            </div>
          </>
        ) : (
          /* Aesthetic Clean Light Studio Gestural Display */
          <div className="p-6 text-center max-w-md space-y-3">
            {/* Elegant Minimalist Icon */}
            <div className={`w-16 h-16 mx-auto rounded-2xl ${
              isLightTheme ? 'bg-white border border-slate-200/90 shadow-md text-cyan-600' : 'bg-slate-900 border border-slate-800 text-cyan-400'
            } flex items-center justify-center transition-all`}>
              <Sparkles className="w-8 h-8 animate-pulse" />
            </div>

            <div className="inline-block px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-700 dark:text-cyan-300 text-xs font-semibold">
              Sign Language Visual Demonstration
            </div>

            {/* Gesture Blueprint Box */}
            <div className={`p-4 rounded-2xl ${
              isLightTheme ? 'bg-white border border-slate-200/80 shadow-sm' : 'bg-slate-900/90 border border-slate-800'
            } text-left space-y-1.5`}>
              <div className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400 font-bold uppercase tracking-wider">
                Gesture Structure & Handshape:
              </div>
              <p className={`text-xs ${isLightTheme ? 'text-slate-700' : 'text-slate-300'} leading-relaxed font-sans`}>
                {entry.description}
              </p>
            </div>
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex items-center gap-2 z-20">
          <div className={`px-3 py-1 rounded-xl backdrop-blur-md ${
            isLightTheme 
              ? 'bg-white/90 border border-slate-200/80 text-slate-800 shadow-sm' 
              : 'bg-slate-950/85 border border-slate-700/60 text-slate-200'
          } flex items-center gap-2`}>
            <span className="w-2 h-2 rounded-full bg-cyan-500"></span>
            <span className="text-xs font-mono font-bold tracking-tight">
              {entry.label}
            </span>
            <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
              isLightTheme ? 'bg-slate-100 text-slate-600' : 'bg-slate-800 text-slate-400'
            }`}>
              {entry.category}
            </span>
          </div>
        </div>

        {/* Theme Toggle (Aesthetic Light Studio vs Dark) */}
        <div className="absolute top-3 right-3 z-20">
          <button
            onClick={() => setIsLightTheme(!isLightTheme)}
            className={`p-1.5 rounded-xl border backdrop-blur-md transition-all cursor-pointer ${
              isLightTheme 
                ? 'bg-white/90 border-slate-200 text-slate-600 hover:text-slate-900 shadow-sm' 
                : 'bg-slate-950/80 border-slate-700 text-slate-400 hover:text-white'
            }`}
            title={isLightTheme ? "Switch to Dark Theme" : "Switch to Aesthetic Light Theme"}
          >
            {isLightTheme ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Control Bar & Grammar Annotation */}
      <div className={`px-5 py-3.5 border-t ${
        isLightTheme ? 'bg-white/80 border-slate-200/80' : 'bg-[#0b1222] border-slate-800/80'
      } flex flex-col gap-2`}>
        <div className="flex items-center justify-between">
          <div>
            <div className={`text-xs font-semibold ${isLightTheme ? 'text-slate-800' : 'text-slate-200'} flex items-center gap-1.5`}>
              <span>Sign Translation:</span>
              <span className="text-cyan-600 dark:text-cyan-400 font-mono font-bold">&quot;{entry.phrase}&quot;</span>
            </div>
            {entry.grammarNote && (
              <div className={`text-[11px] ${isLightTheme ? 'text-slate-500' : 'text-slate-400'} flex items-center gap-1 mt-0.5`}>
                <Info className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                <span>{entry.grammarNote}</span>
              </div>
            )}
          </div>

          {/* Media Player Controls if video available */}
          {hasWorkingMedia && (
            <div className="flex items-center gap-2">
              <button
                onClick={togglePlay}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isLightTheme 
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200' 
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                onClick={restartVideo}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isLightTheme 
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200' 
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

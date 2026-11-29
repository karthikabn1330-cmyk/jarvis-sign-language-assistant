import React, { useState, useEffect } from 'react';
import { 
  Video, 
  Search, 
  Sparkles, 
  BookOpen, 
  Info, 
  CheckCircle2, 
  AlertTriangle,
  Play,
  RotateCcw,
  ArrowRight
} from 'lucide-react';
import { SignVideoPlayer } from '../components/SignVideoPlayer';
import { dictionaryService } from '../data/islDictionary';
import { DictionaryEntry } from '../types';

interface TextToSignProps {
  initialSearchText?: string;
}

export const TextToSign: React.FC<TextToSignProps> = ({ initialSearchText = '' }) => {
  const [inputText, setInputText] = useState<string>(initialSearchText);
  const [matchedEntry, setMatchedEntry] = useState<DictionaryEntry | null>(null);
  const [allEntries, setAllEntries] = useState<DictionaryEntry[]>([]);

  useEffect(() => {
    const list = dictionaryService.getEntries();
    setAllEntries(list);
    if (initialSearchText) {
      handleSearch(initialSearchText);
    } else if (list.length > 0) {
      setMatchedEntry(list[0]);
    }
  }, [initialSearchText]);

  const handleSearch = (query: string) => {
    const clean = query.trim();
    if (!clean) {
      if (allEntries.length > 0) setMatchedEntry(allEntries[0]);
      return;
    }

    const match = dictionaryService.findBestMatch(clean);
    if (match) {
      setMatchedEntry(match);
    } else {
      // Create explicit query entry with verified unavailable status
      setMatchedEntry({
        id: `query_${Date.now()}`,
        phrase: clean,
        label: clean.toUpperCase(),
        category: 'Professional communication',
        isVerifiedAvailable: false,
        description: `Natural language query: "${clean}". Certified Indian Sign Language recording is pending verification in the media repository.`,
        grammarNote: 'In ISL, word-for-word English translation is linguistically incorrect; signs follow Topic-Comment visual syntax.'
      });
    }
  };

  const handleSelectPredefined = (entry: DictionaryEntry) => {
    setInputText(entry.phrase);
    setMatchedEntry(entry);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Title */}
      <div className="border-b border-slate-800/80 pb-4">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-sky-950/80 border border-sky-500/30 text-sky-300 text-xs font-mono font-semibold mb-1">
          <Video className="w-3.5 h-3.5" />
          <span>MODULE D: TEXT TO SIGN VISUALIZER</span>
        </div>
        <h2 className="text-2xl font-bold text-white tracking-tight">
          Text to Sign Language Visualizer
        </h2>
        <p className="text-xs text-slate-400">
          Syntactic mapping of English speech/text to verified Indian Sign Language (ISL) video demonstrations.
        </p>
      </div>

      {/* ISL Linguistic Notice Banner */}
      <div className="p-4 rounded-2xl bg-[#091024] border border-sky-500/30 flex items-start gap-3">
        <Info className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 leading-relaxed">
          <strong className="text-sky-300">Linguistic Framework Note:</strong> Indian Sign Language (ISL) possesses its own distinct spatial grammar, facial morphology, and syntax (Topic-Comment structure). Direct word-for-word English translation does not represent true ISL. This engine surfaces verified phrase-level sign demonstrations.
        </div>
      </div>

      {/* Main Grid: Search & Player */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (7 cols): Video Player & Sign Details */}
        <div className="lg:col-span-7 space-y-4">
          <SignVideoPlayer
            entry={matchedEntry}
            heightClass="h-[400px]"
          />

          {/* Grammar & Linguistic Annotation Card */}
          {matchedEntry && (
            <div className="p-5 rounded-2xl bg-[#090f1d] border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-slate-400 uppercase tracking-wider font-semibold">
                  ISL Linguistic Breakdown
                </span>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                  matchedEntry.isVerifiedAvailable 
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-600' 
                    : 'bg-amber-950 text-amber-300 border border-amber-600'
                }`}>
                  {matchedEntry.isVerifiedAvailable ? 'VERIFIED ASSET' : 'VERIFICATION PENDING'}
                </span>
              </div>

              <div>
                <div className="text-sm font-bold text-slate-200 mb-1">
                  Gesture Architecture & Handshape:
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {matchedEntry.description}
                </p>
              </div>

              {matchedEntry.grammarNote && (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-cyan-300 font-mono">
                  &bull; Grammar Note: {matchedEntry.grammarNote}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right (5 cols): Search Input & 10 Core Demonstration Phrases */}
        <div className="lg:col-span-5 space-y-5">
          {/* Search Box */}
          <div className="p-5 rounded-2xl bg-[#090f1d] border border-slate-800 shadow-xl space-y-3">
            <h3 className="text-xs font-bold font-mono tracking-wider text-slate-300 uppercase flex items-center gap-2">
              <Search className="w-4 h-4 text-sky-400" />
              <span>Search Sign Library</span>
            </h3>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter word or phrase (e.g. 'Good morning')..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch(inputText)}
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400 font-sans"
              />
              <button
                onClick={() => handleSearch(inputText)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <span>Find</span>
              </button>
            </div>
          </div>

          {/* 10 Core Demonstration Phrases List */}
          <div className="p-5 rounded-2xl bg-[#090f1d] border border-slate-800 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold font-mono tracking-wider text-slate-300 uppercase flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-sky-400" />
                <span>10 Demonstration Phrases</span>
              </h3>
              <span className="text-[10px] font-mono text-slate-500">
                Click to inspect
              </span>
            </div>

            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {allEntries.slice(0, 10).map((entry, idx) => {
                const isSelected = matchedEntry?.id === entry.id;
                return (
                  <div
                    key={entry.id}
                    onClick={() => handleSelectPredefined(entry)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-sky-950/40 border-sky-500/60 shadow-[0_0_15px_rgba(56,189,248,0.15)]'
                        : 'bg-slate-900/70 hover:bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-slate-500">
                          #{idx + 1}
                        </span>
                        <span className="text-xs font-bold text-slate-200">
                          {entry.phrase}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                        Category: {entry.category}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                        entry.isVerifiedAvailable 
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/60' 
                          : 'bg-amber-950 text-amber-300 border border-amber-700/60'
                      }`}>
                        {entry.isVerifiedAvailable ? 'Verified' : 'Pending'}
                      </span>
                      <ArrowRight className={`w-3.5 h-3.5 ${isSelected ? 'text-sky-400' : 'text-slate-600'}`} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

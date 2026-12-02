import React, { useState, useEffect } from 'react';
import { Video, Search, ArrowRight, BookOpen } from 'lucide-react';
import { SignAvatar3D } from '../components/SignAvatar3D';
import { dictionaryService } from '../data/islDictionary';
import { DictionaryEntry } from '../types';

interface TextToSignProps {
  initialSearchText?: string;
}

const CONVERSATION_SENTENCES = [
  'What are you doing?',
  'How are you?',
  'What kind of job you do?',
  'Why this project is important?',
  'Good morning, nice to meet you',
  'We need to discuss the project',
  'When is the next meeting?',
  'I am a student learning computer science',
  'Thank you for helping me',
  'Please explain this work',
];

export const TextToSign: React.FC<TextToSignProps> = ({ initialSearchText = '' }) => {
  const [inputText, setInputText] = useState<string>(initialSearchText || 'What are you doing?');
  const [activePhrase, setActivePhrase] = useState<string>(initialSearchText || 'What are you doing?');
  const [allEntries, setAllEntries] = useState<DictionaryEntry[]>([]);

  useEffect(() => {
    setAllEntries(dictionaryService.getEntries());
    if (initialSearchText) {
      setInputText(initialSearchText);
      setActivePhrase(initialSearchText);
    }
  }, [initialSearchText]);

  const handlePlayPhrase = (phrase: string) => {
    const clean = phrase.trim();
    if (!clean) return;
    setInputText(clean);
    setActivePhrase(clean);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div className="border-b border-slate-800/80 pb-4">
        <h2 className="text-2xl font-bold text-white tracking-tight">
          3D Sign Language Video Simulator
        </h2>
        <p className="text-xs text-slate-400">
          Converts spoken or typed sentences into Indian Sign Language grammar and animates sculpted 3D human hands with subtitles.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <SignAvatar3D text={activePhrase} heightClass="h-[410px]" autoPlay={true} />
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="p-5 rounded-2xl bg-[#090f1d] border border-slate-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Search className="w-4 h-4 text-cyan-400" />
              <span>Type Any Sentence to Animate</span>
            </h3>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. Why this project is important?"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handlePlayPhrase(inputText)}
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button
                onClick={() => handlePlayPhrase(inputText)}
                className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Animate
              </button>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#090f1d] border border-slate-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Video className="w-4 h-4 text-cyan-400" />
              <span>Daily, Student &amp; Corporate Sentences</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              {CONVERSATION_SENTENCES.map((phrase) => (
                <button
                  key={phrase}
                  onClick={() => handlePlayPhrase(phrase)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer ${
                    activePhrase.toLowerCase() === phrase.toLowerCase()
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-semibold'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {phrase}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#090f1d] border border-slate-800 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-cyan-400" />
              <span>Dictionary Signs</span>
            </h3>

            <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
              {allEntries.slice(0, 14).map((entry) => (
                <div
                  key={entry.id}
                  onClick={() => handlePlayPhrase(entry.phrase)}
                  className="p-3 rounded-xl border bg-slate-900/70 hover:bg-slate-900 border-slate-800 hover:border-cyan-500/40 transition-all cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-200">{entry.phrase}</div>
                    <div className="text-[10px] text-slate-400">{entry.category}</div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Search, 
  Plus, 
  Filter, 
  RotateCcw, 
  Trash2, 
  CheckCircle, 
  AlertCircle,
  Video,
  Info
} from 'lucide-react';
import { dictionaryService } from '../data/islDictionary';
import { DictionaryEntry } from '../types';

export const DictionaryPage: React.FC = () => {
  const [entries, setEntries] = useState<DictionaryEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  // Form State for Adding New Sign
  const [newPhrase, setNewPhrase] = useState<string>('');
  const [newLabel, setNewLabel] = useState<string>('');
  const [newCategory, setNewCategory] = useState<DictionaryEntry['category']>('Professional communication');
  const [newDescription, setNewDescription] = useState<string>('');
  const [newGrammarNote, setNewGrammarNote] = useState<string>('');
  const [newVideoUrl, setNewVideoUrl] = useState<string>('');
  const [newIsVerified, setNewIsVerified] = useState<boolean>(false);

  const categories: string[] = [
    'All',
    'Greetings',
    'Business communication',
    'Meetings',
    'Numbers',
    'Common expressions',
    'Professional communication'
  ];

  useEffect(() => {
    setEntries(dictionaryService.getEntries());
  }, []);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhrase.trim() || !newLabel.trim()) {
      alert('Phrase and Label are required.');
      return;
    }

    dictionaryService.addEntry({
      phrase: newPhrase.trim(),
      label: newLabel.trim(),
      category: newCategory,
      description: newDescription.trim() || 'Custom user recorded sign description.',
      grammarNote: newGrammarNote.trim() || undefined,
      videoUrl: newVideoUrl.trim() || undefined,
      isVerifiedAvailable: newIsVerified
    });

    setEntries([...dictionaryService.getEntries()]);
    setIsAddModalOpen(false);

    // Reset Form
    setNewPhrase('');
    setNewLabel('');
    setNewDescription('');
    setNewGrammarNote('');
    setNewVideoUrl('');
    setNewIsVerified(false);
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this dictionary entry?')) {
      dictionaryService.deleteEntry(id);
      setEntries([...dictionaryService.getEntries()]);
    }
  };

  const handleResetDefaults = () => {
    if (confirm('Reset dictionary to original verified entries?')) {
      dictionaryService.resetToDefault();
      setEntries([...dictionaryService.getEntries()]);
    }
  };

  // Filter and search
  const filteredEntries = entries.filter((entry) => {
    const matchesCategory = selectedCategory === 'All' || entry.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesQuery = !q || 
      entry.phrase.toLowerCase().includes(q) ||
      entry.label.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-amber-950/80 border border-amber-500/30 text-amber-300 text-xs font-mono font-semibold mb-1">
            <BookOpen className="w-3.5 h-3.5" />
            <span>MODULE F: LINGUISTIC REPOSITORY</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Sign Language Lexical Dictionary
          </h2>
          <p className="text-xs text-slate-400">
            Searchable Indian Sign Language vocabulary cataloged across professional enterprise domains.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs shadow-[0_0_15px_rgba(0,242,254,0.3)] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Entry</span>
          </button>
          <button
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
            <span>Reset Library</span>
          </button>
        </div>
      </div>

      {/* Search Bar & Category Filter Pills */}
      <div className="p-5 rounded-2xl bg-[#090f1d] border border-slate-800 space-y-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by English phrase, ISL gesture label, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-xs md:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-sans"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="text-xs font-mono text-slate-400 flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5 text-cyan-400" />
            <span>Categories:</span>
          </div>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(0,242,254,0.3)]'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Dictionary Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredEntries.map((entry) => (
          <div
            key={entry.id}
            className="p-5 rounded-2xl bg-[#090f1d] border border-slate-800/90 hover:border-slate-700 transition-all flex flex-col justify-between space-y-3"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-300 font-semibold">
                  {entry.category}
                </span>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                  entry.isVerifiedAvailable
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/60'
                    : 'bg-amber-950 text-amber-300 border border-amber-700/60'
                }`}>
                  {entry.isVerifiedAvailable ? 'Verified Media' : 'Media Pending'}
                </span>
              </div>

              <h4 className="text-base font-bold text-white mb-1">
                &quot;{entry.phrase}&quot;
              </h4>
              <div className="text-xs font-mono text-cyan-400 mb-2">
                Sign: {entry.label}
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                {entry.description}
              </p>

              {entry.grammarNote && (
                <div className="mt-3 p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 text-[11px] text-slate-300 flex items-start gap-1.5">
                  <Info className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                  <span>{entry.grammarNote}</span>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-[10px] font-mono text-slate-500">
                ID: {entry.id}
              </span>
              <button
                onClick={() => handleDelete(entry.id)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-900 transition-colors"
                title="Delete entry"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredEntries.length === 0 && (
        <div className="p-12 text-center text-slate-500 text-xs rounded-2xl border border-dashed border-slate-800">
          No matching dictionary entries found for &quot;{searchQuery}&quot; in category &quot;{selectedCategory}&quot;.
        </div>
      )}

      {/* Modal for Adding New Entry */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#090f1d] border border-cyan-500/30 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" />
                <span>Add Local Sign Dictionary Entry</span>
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  English Phrase:
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 'Good evening' or 'Schedule a review'"
                  value={newPhrase}
                  onChange={(e) => setNewPhrase(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  ISL Sign Label:
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 'GOOD EVENING' or 'SCHEDULE'"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Category:
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="Greetings">Greetings</option>
                  <option value="Business communication">Business communication</option>
                  <option value="Meetings">Meetings</option>
                  <option value="Numbers">Numbers</option>
                  <option value="Common expressions">Common expressions</option>
                  <option value="Professional communication">Professional communication</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  Linguistic Gesture Description:
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe handshape, palm orientation, and trajectory..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">
                  ISL Grammar / Syntax Note (Optional):
                </label>
                <input
                  type="text"
                  placeholder="e.g. 'Topic-Comment syntax required with head nod'"
                  value={newGrammarNote}
                  onChange={(e) => setNewGrammarNote(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="verifiedCheck"
                  checked={newIsVerified}
                  onChange={(e) => setNewIsVerified(e.target.checked)}
                  className="rounded bg-slate-900 border-slate-700 text-cyan-400"
                />
                <label htmlFor="verifiedCheck" className="text-xs text-slate-300 font-mono">
                  Mark as certified verified ISL media asset
                </label>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

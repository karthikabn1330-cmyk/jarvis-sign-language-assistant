import { DictionaryEntry } from '../types';

const STORAGE_KEY = 'jarvis_isl_dictionary_v1';

export const INITIAL_ISL_DICTIONARY: DictionaryEntry[] = [
  {
    id: 'dict_hello',
    phrase: 'Hello',
    label: 'Hello / Namaste',
    category: 'Greetings',
    videoUrl: '/videos/hello.mp4',
    isVerifiedAvailable: true,
    description: 'Raised flat right hand open, palm facing outward, moved gently from forehead or chest outward in a welcoming wave.',
    grammarNote: 'In ISL, greeting handshape is placed near eye level to maintain natural eye contact.'
  },
  {
    id: 'dict_good_morning',
    phrase: 'Good morning',
    label: 'Good Morning',
    category: 'Greetings',
    videoUrl: '/videos/good_morning.mp4',
    isVerifiedAvailable: true,
    description: 'Right hand thumbs up (Good) followed by cupped hands rising like the sun from horizon (Morning).',
    grammarNote: 'Compound sign: [GOOD] + [SUNRISE/MORNING]. Facials include an alert pleasant expression.'
  },
  {
    id: 'dict_thank_you',
    phrase: 'Thank you',
    label: 'Thank You',
    category: 'Common expressions',
    videoUrl: '/videos/thank_you.mp4',
    isVerifiedAvailable: true,
    description: 'Flat open hand touches fingertips gently to chin/lips, then arcs outward toward the person being addressed.',
    grammarNote: 'Directly aimed at recipient. Head nod accompanies gesture.'
  },
  {
    id: 'dict_welcome',
    phrase: 'Welcome',
    label: 'Welcome',
    category: 'Greetings',
    videoUrl: '/videos/welcome.mp4',
    isVerifiedAvailable: true,
    description: 'Both hands open, palms facing inward/upward, swept smoothly toward the torso inviting the person in.',
    grammarNote: 'Two-hand symmetrical sign indicating hospitality.'
  },
  {
    id: 'dict_how_are_you',
    phrase: 'How are you?',
    label: 'How Are You',
    category: 'Common expressions',
    videoUrl: '/videos/how_are_you.mp4',
    isVerifiedAvailable: false,
    description: 'Pointing index finger toward the person (YOU), followed by cupped hands rotating outward with questioning facial expression (HOW/FEEL).',
    grammarNote: 'ISL syntax: [YOU] + [HEALTH/HOW] + [WH-question furrowed brows].'
  },
  {
    id: 'dict_please_explain',
    phrase: 'Please explain',
    label: 'Please Explain',
    category: 'Professional communication',
    videoUrl: '/videos/please_explain.mp4',
    isVerifiedAvailable: false,
    description: 'Circular rubbing of chest with flat open palm (PLEASE) followed by both hands extending open palms alternating back and forth (EXPLAIN/CLARIFY).',
    grammarNote: 'Important in executive meetings for requesting technical clarification.'
  },
  {
    id: 'dict_i_understand',
    phrase: 'I understand',
    label: 'I Understand',
    category: 'Professional communication',
    videoUrl: '/videos/i_understand.mp4',
    isVerifiedAvailable: true,
    description: 'Right index finger flicked upward near temple/forehead, accompanied by confident affirmative head nod.',
    grammarNote: 'Visual metaphor of a light bulb / comprehension turning on in the mind.'
  },
  {
    id: 'dict_discuss_project',
    phrase: 'We need to discuss the project',
    label: 'Discuss Project',
    category: 'Business communication',
    videoUrl: '/videos/discuss_project.mp4',
    isVerifiedAvailable: false,
    description: "Both hands with index and thumb forming 'P' or 'PLAN' gesture, followed by open index fingers circling each other (DISCUSS/MEETING).",
    grammarNote: 'ISL topic-comment structure puts [PROJECT] first, followed by [DISCUSS] + [NEED].'
  },
  {
    id: 'dict_next_meeting',
    phrase: 'When is the next meeting?',
    label: 'Next Meeting When',
    category: 'Meetings',
    videoUrl: '/videos/next_meeting.mp4',
    isVerifiedAvailable: false,
    description: 'Left forearm horizontal, right hand touches wrist (MEETING/TIME), then right hand moves forward (NEXT), followed by wriggling fingers with questioning gaze (WHEN).',
    grammarNote: 'Question word [WHEN] is placed at the end of the sentence with head tilt.'
  },
  {
    id: 'dict_goodbye',
    phrase: 'Goodbye',
    label: 'Goodbye',
    category: 'Greetings',
    videoUrl: '/videos/goodbye.mp4',
    isVerifiedAvailable: true,
    description: 'Open hand held upright at chest level with fingers waving outward smoothly toward the departing colleague.',
    grammarNote: 'Accompanied by a gentle parting nod and warm facial expression.'
  },
  // Additional categories for professional completeness
  {
    id: 'dict_num_one',
    phrase: 'One',
    label: 'Number 1',
    category: 'Numbers',
    videoUrl: '',
    isVerifiedAvailable: false,
    description: 'Index finger pointed upward vertically, palm facing inward.',
    grammarNote: 'Standard Indian Sign Language numerical indicator.'
  },
  {
    id: 'dict_num_two',
    phrase: 'Two',
    label: 'Number 2',
    category: 'Numbers',
    videoUrl: '',
    isVerifiedAvailable: false,
    description: 'Index and middle fingers extended upward in V shape.',
    grammarNote: 'Standard Indian Sign Language numerical indicator.'
  },
  {
    id: 'dict_agreement',
    phrase: 'Agreement reached',
    label: 'Deal / Agreement',
    category: 'Business communication',
    videoUrl: '',
    isVerifiedAvailable: false,
    description: 'Both hands clasping together in a firm professional handshake motion.',
    grammarNote: 'Widely used in corporate and negotiation contexts.'
  }
];

class DictionaryService {
  private entries: DictionaryEntry[] = [];

  constructor() {
    this.loadEntries();
  }

  public loadEntries(): DictionaryEntry[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.entries = parsed;
          return this.entries;
        }
      }
    } catch (e) {
      console.warn('Failed loading dictionary from storage:', e);
    }

    this.entries = [...INITIAL_ISL_DICTIONARY];
    this.saveEntries();
    return this.entries;
  }

  public saveEntries(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.entries));
    } catch (e) {
      console.error('Failed saving dictionary to storage:', e);
    }
  }

  public getEntries(): DictionaryEntry[] {
    return this.entries;
  }

  public addEntry(entry: Omit<DictionaryEntry, 'id'>): DictionaryEntry {
    const newEntry: DictionaryEntry = {
      ...entry,
      id: `custom_dict_${Date.now()}`
    };
    this.entries.unshift(newEntry);
    this.saveEntries();
    return newEntry;
  }

  public deleteEntry(id: string): void {
    this.entries = this.entries.filter(e => e.id !== id);
    this.saveEntries();
  }

  public resetToDefault(): void {
    this.entries = [...INITIAL_ISL_DICTIONARY];
    this.saveEntries();
  }

  /**
   * Search dictionary by phrase, label, or category
   */
  public search(query: string): DictionaryEntry[] {
    const q = query.toLowerCase().trim();
    if (!q) return this.entries;

    return this.entries.filter(e =>
      e.phrase.toLowerCase().includes(q) ||
      e.label.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q) ||
      e.description.toLowerCase().includes(q)
    );
  }

  /**
   * Match an incoming speech transcript or text against verified dictionary phrases
   */
  public findBestMatch(text: string): DictionaryEntry | null {
    if (!text) return null;
    const clean = text.toLowerCase().trim();

    // 1. Exact match on phrase or label
    for (const item of this.entries) {
      if (clean === item.phrase.toLowerCase() || clean === item.label.toLowerCase()) {
        return item;
      }
    }

    // 2. Substring or keyword match
    for (const item of this.entries) {
      const phraseLower = item.phrase.toLowerCase();
      const labelLower = item.label.toLowerCase();
      if (clean.includes(phraseLower) || phraseLower.includes(clean) || clean.includes(labelLower)) {
        return item;
      }
    }

    // 3. Keyword token matching
    const tokens = clean.split(/\s+/).filter(w => w.length > 2);
    let bestMatch: DictionaryEntry | null = null;
    let maxMatchedTokens = 0;

    for (const item of this.entries) {
      const phraseTokens = item.phrase.toLowerCase().split(/\s+/);
      const matchCount = tokens.filter(t => phraseTokens.some(pt => pt.includes(t) || t.includes(pt))).length;
      if (matchCount > maxMatchedTokens) {
        maxMatchedTokens = matchCount;
        bestMatch = item;
      }
    }

    return maxMatchedTokens > 0 ? bestMatch : null;
  }
}

export const dictionaryService = new DictionaryService();

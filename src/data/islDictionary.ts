import { DictionaryEntry } from '../types';

export const INITIAL_ISL_DICTIONARY: DictionaryEntry[] = [
  // Greetings & Core Expressions
  {
    id: 'dict_hello',
    phrase: 'Hello',
    label: 'Hello / Namaste',
    category: 'Greetings',
    videoUrl: '/videos/hello.mp4',
    isVerifiedAvailable: true,
    description: 'Raised flat right hand open with all five fingers extended, palm facing outward in a welcoming wave.',
    grammarNote: 'In ISL, greeting handshape is placed near chest or eye level to maintain natural eye contact.'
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
    isVerifiedAvailable: true,
    description: 'Pointing index finger toward the person (YOU), followed by cupped hands rotating outward with questioning facial expression (HOW/FEEL).',
    grammarNote: 'ISL syntax: [YOU] + [HEALTH/HOW] + [WH-question furrowed brows].'
  },
  {
    id: 'dict_i_love_you',
    phrase: 'I love you',
    label: 'I Love You',
    category: 'Common expressions',
    videoUrl: '',
    isVerifiedAvailable: true,
    description: 'Thumb, index finger, and pinky finger fully extended upward while middle and ring fingers curled down into palm (ILY sign).',
    grammarNote: 'Universally recognized visual sign combining I, L, and Y handshapes.'
  },
  {
    id: 'dict_best_of_luck',
    phrase: 'Best of luck',
    label: 'Best of Luck',
    category: 'Common expressions',
    videoUrl: '',
    isVerifiedAvailable: true,
    description: 'Both thumbs up raised with encouraging smile, or index and middle fingers crossed in wishing gesture.',
    grammarNote: 'Common encouragement gesture in Indian and international sign language.'
  },
  {
    id: 'dict_like',
    phrase: 'Like',
    label: 'Like',
    category: 'Common expressions',
    videoUrl: '',
    isVerifiedAvailable: true,
    description: 'Thumbs up gesture held upright at chest level with an affirmative nod.',
    grammarNote: 'Affirmative evaluation sign.'
  },
  {
    id: 'dict_remember',
    phrase: 'Remember',
    label: 'Remember',
    category: 'Common expressions',
    videoUrl: '',
    isVerifiedAvailable: true,
    description: 'Thumb touching temple/forehead, then brought down to touch the opposite thumb nail.',
    grammarNote: 'Memory retention gesture rooted in mental awareness.'
  },
  {
    id: 'dict_you',
    phrase: 'You',
    label: 'You',
    category: 'Pronouns',
    videoUrl: '',
    isVerifiedAvailable: true,
    description: 'Index finger pointed directly toward the person in conversation.',
    grammarNote: 'Deictic pronoun pointing in signing space.'
  },
  {
    id: 'dict_me',
    phrase: 'I / Me',
    label: 'I / Me',
    category: 'Pronouns',
    videoUrl: '',
    isVerifiedAvailable: true,
    description: 'Index finger pointed inwards touching the center of the chest.',
    grammarNote: 'First person self-reference in sign language.'
  },
  {
    id: 'dict_please_explain',
    phrase: 'Please explain',
    label: 'Please Explain',
    category: 'Professional communication',
    videoUrl: '/videos/please_explain.mp4',
    isVerifiedAvailable: true,
    description: 'Circular rubbing of chest with flat open palm (PLEASE) followed by both hands extending open palms alternating back and forth (EXPLAIN).',
    grammarNote: 'Important in professional meetings for requesting technical clarification.'
  },
  {
    id: 'dict_i_understand',
    phrase: 'I understand',
    label: 'I Understand',
    category: 'Professional communication',
    videoUrl: '/videos/i_understand.mp4',
    isVerifiedAvailable: true,
    description: 'Right index finger flicked upward near temple/forehead, accompanied by confident affirmative head nod.',
    grammarNote: 'Visual metaphor of comprehension turning on in the mind.'
  },
  {
    id: 'dict_discuss_project',
    phrase: 'We need to discuss the project',
    label: 'Discuss Project',
    category: 'Business communication',
    videoUrl: '/videos/discuss_project.mp4',
    isVerifiedAvailable: true,
    description: "Both hands with index and thumb forming 'P' or 'PLAN' gesture, followed by open index fingers circling each other (DISCUSS/MEETING).",
    grammarNote: 'ISL topic-comment structure puts [PROJECT] first, followed by [DISCUSS] + [NEED].'
  },
  {
    id: 'dict_next_meeting',
    phrase: 'When is the next meeting?',
    label: 'Next Meeting When',
    category: 'Meetings',
    videoUrl: '/videos/next_meeting.mp4',
    isVerifiedAvailable: true,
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
  {
    id: 'dict_yes',
    phrase: 'Yes',
    label: 'Yes',
    category: 'Responses',
    videoUrl: '',
    isVerifiedAvailable: true,
    description: 'Fist held at shoulder level, nodding up and down from the wrist like a head nodding yes.',
    grammarNote: 'Standard affirmative response.'
  },
  {
    id: 'dict_no',
    phrase: 'No',
    label: 'No',
    category: 'Responses',
    videoUrl: '',
    isVerifiedAvailable: true,
    description: 'Index and middle fingers snap down quickly against the thumb, resembling a mouth closing in refusal.',
    grammarNote: 'Standard negative response with subtle head shake.'
  },

  // Alphabet A to Z
  ...['A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z'].map(letter => ({
    id: `dict_alpha_${letter.toLowerCase()}`,
    phrase: letter,
    label: `Letter ${letter}`,
    category: 'Alphabet (Finger Spelling)',
    videoUrl: '',
    isVerifiedAvailable: true,
    description: `Standard finger-spelling handshape representing letter ${letter} in sign language communication.`,
    grammarNote: 'Used for spelling names, terminology, and abbreviations.'
  })),

  // Numbers 0 to 9
  ...['0','1','2','3','4','5','6','7','8','9'].map(num => ({
    id: `dict_num_${num}`,
    phrase: num,
    label: `Number ${num}`,
    category: 'Numbers',
    videoUrl: '',
    isVerifiedAvailable: true,
    description: `Single hand numerical indicator for ${num}.`,
    grammarNote: 'Used in quantification, counts, times, and measurements.'
  }))
];

class DictionaryService {
  private entries: DictionaryEntry[] = [];
  private readonly storageKey = 'jarvis_isl_dictionary_v2';

  constructor() {
    this.loadEntries();
  }

  private loadEntries(): void {
    if (typeof window === 'undefined') {
      this.entries = INITIAL_ISL_DICTIONARY;
      return;
    }

    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length >= INITIAL_ISL_DICTIONARY.length) {
          this.entries = parsed;
          return;
        }
      }
    } catch (e) {
      console.warn('Failed reading dictionary from storage:', e);
    }

    // Default seed
    this.entries = INITIAL_ISL_DICTIONARY;
    this.saveEntries();
  }

  private saveEntries(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.entries));
    } catch (e) {
      console.warn('Failed saving dictionary to storage:', e);
    }
  }

  public getAllEntries(): DictionaryEntry[] {
    return [...this.entries];
  }

  public getEntries(): DictionaryEntry[] {
    return this.getAllEntries();
  }

  public getCategories(): string[] {
    const cats = new Set(this.entries.map(e => e.category));
    return Array.from(cats);
  }

  public findMatchingEntry(query: string): DictionaryEntry | null {
    if (!query) return null;
    const clean = query.trim().toLowerCase();

    // 1. Exact phrase or label match
    const exact = this.entries.find(e => 
      e.phrase.toLowerCase() === clean || 
      e.label.toLowerCase() === clean
    );
    if (exact) return exact;

    // 2. Contains match
    const partial = this.entries.find(e => 
      e.phrase.toLowerCase().includes(clean) || 
      clean.includes(e.phrase.toLowerCase()) ||
      e.label.toLowerCase().includes(clean)
    );
    if (partial) return partial;

    // 3. Word token overlap
    const queryTokens = clean.split(/\s+/).filter(Boolean);
    for (const entry of this.entries) {
      const entryTokens = entry.phrase.toLowerCase().split(/\s+/).filter(Boolean);
      const overlap = queryTokens.some(q => entryTokens.includes(q));
      if (overlap) return entry;
    }

    return null;
  }

  public findBestMatch(query: string): DictionaryEntry | null {
    return this.findMatchingEntry(query);
  }

  public addEntry(entry: Omit<DictionaryEntry, 'id'>): DictionaryEntry {
    const newEntry: DictionaryEntry = {
      ...entry,
      id: `dict_custom_${Date.now()}`
    };
    this.entries.unshift(newEntry);
    this.saveEntries();
    return newEntry;
  }

  public deleteEntry(id: string): boolean {
    const initialLen = this.entries.length;
    this.entries = this.entries.filter(e => e.id !== id);
    if (this.entries.length !== initialLen) {
      this.saveEntries();
      return true;
    }
    return false;
  }

  public resetToDefaults(): void {
    this.entries = INITIAL_ISL_DICTIONARY;
    this.saveEntries();
  }

  public resetToDefault(): void {
    this.resetToDefaults();
  }
}

export const dictionaryService = new DictionaryService();

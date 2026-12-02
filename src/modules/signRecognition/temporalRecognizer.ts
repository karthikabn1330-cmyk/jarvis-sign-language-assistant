import { HandData } from '../../types';
import { computeFingerExtensions2D, dist2D, getPalmScale2D } from './normalizer';

export interface FrameSnapshot {
  timestamp: number;
  handsCount: number;
  wrist1: { x: number; y: number };
  wrist2: { x: number; y: number } | null;
  palmScale: number;
  ext1: [number, number, number, number, number];
  ext2: [number, number, number, number, number] | null;
  pinch1: number;
  wristSeparation: number;
  indexMidSpread1: number;
}

export interface TemporalMatchResult {
  label: string;
  confidence: number;
  motionType: string;
}

const MAX_WINDOW_MS = 1200;
const MIN_MOTION_FRAMES = 8;

/**
 * Analyzes frame-by-frame hand trajectories over a sliding ~1.2s window
 * to recognize dynamic sign language words and movements accurately.
 */
class TemporalMotionRecognizer {
  private buffer: FrameSnapshot[] = [];

  public reset(): void {
    this.buffer = [];
  }

  public pushAndEvaluate(hands: HandData[], nowMs: number = performance.now()): TemporalMatchResult | null {
    if (!hands || hands.length === 0) {
      // Keep brief grace period (350ms) before resetting buffer so brief occlusions don't lose motion
      this.buffer = this.buffer.filter(f => nowMs - f.timestamp < 350);
      return null;
    }

    const sorted = [...hands]
      .filter(h => h.landmarks && h.landmarks.length >= 21)
      .slice(0, 2)
      .sort((a, b) => a.landmarks[0].x - b.landmarks[0].x);

    if (sorted.length === 0) return null;

    const h1 = sorted[0].landmarks;
    const h2 = sorted[1]?.landmarks || null;
    const s1 = getPalmScale2D(h1);
    const s2 = h2 ? getPalmScale2D(h2) : s1;
    const palmScale = h2 ? 0.5 * (s1 + s2) : s1;

    const snap: FrameSnapshot = {
      timestamp: nowMs,
      handsCount: sorted.length,
      wrist1: { x: h1[0].x, y: h1[0].y },
      wrist2: h2 ? { x: h2[0].x, y: h2[0].y } : null,
      palmScale,
      ext1: computeFingerExtensions2D(h1),
      ext2: h2 ? computeFingerExtensions2D(h2) : null,
      pinch1: dist2D(h1[4], h1[8]) / s1,
      wristSeparation: h2 ? dist2D(h1[0], h2[0]) / palmScale : 0,
      indexMidSpread1: dist2D(h1[8], h1[12]) / s1,
    };

    this.buffer.push(snap);
    this.buffer = this.buffer.filter(f => nowMs - f.timestamp <= MAX_WINDOW_MS);

    if (this.buffer.length < MIN_MOTION_FRAMES) {
      return null;
    }

    return this.detectDynamicGesture();
  }

  private countDirectionReversals(values: number[], minStep: number): number {
    if (values.length < 4) return 0;
    let reversals = 0;
    let lastDir = 0;
    let anchor = values[0];
    for (let i = 1; i < values.length; i++) {
      const diff = values[i] - anchor;
      if (Math.abs(diff) >= minStep) {
        const dir = diff > 0 ? 1 : -1;
        if (lastDir !== 0 && dir !== lastDir) {
          reversals += 1;
        }
        lastDir = dir;
        anchor = values[i];
      }
    }
    return reversals;
  }

  private detectDynamicGesture(): TemporalMatchResult | null {
    const recent = this.buffer.slice(-18);
    if (recent.length < MIN_MOTION_FRAMES) return null;

    const first = recent[0];
    const last = recent[recent.length - 1];
    const meanScale = recent.reduce((a, f) => a + f.palmScale, 0) / recent.length;

    const xs = recent.map(f => f.wrist1.x);
    const ys = recent.map(f => f.wrist1.y);
    const xRange = (Math.max(...xs) - Math.min(...xs)) / meanScale;
    const yRange = (Math.max(...ys) - Math.min(...ys)) / meanScale;
    const netDx = (last.wrist1.x - first.wrist1.x) / meanScale;
    const netDy = (last.wrist1.y - first.wrist1.y) / meanScale; // negative = moved UP

    const xReversals = this.countDirectionReversals(xs, meanScale * 0.09);
    const yReversals = this.countDirectionReversals(ys, meanScale * 0.08);

    // Mean finger extensions over recent frames
    const avgExt1 = [0, 1, 2, 3, 4].map(
      idx => recent.reduce((sum, f) => sum + f.ext1[idx], 0) / recent.length
    );
    const isOpen1 = avgExt1[1] > 0.72 && avgExt1[2] > 0.72 && avgExt1[3] > 0.72;
    const isFist1 = avgExt1[1] < 0.56 && avgExt1[2] < 0.56 && avgExt1[3] < 0.56;
    const isTwoFingers1 = avgExt1[1] > 0.74 && avgExt1[2] > 0.74 && avgExt1[3] < 0.56 && avgExt1[4] < 0.56;

    const twoHandFrames = recent.filter(f => f.handsCount === 2 && f.ext2 !== null);

    // ================= 2-HAND DYNAMIC MOTION SIGNS =================
    if (twoHandFrames.length >= Math.floor(recent.length * 0.65)) {
      const fStart = twoHandFrames[0];
      const fEnd = twoHandFrames[twoHandFrames.length - 1];
      const avgExt2 = [0, 1, 2, 3, 4].map(
        idx => twoHandFrames.reduce((sum, f) => sum + (f.ext2 ? f.ext2[idx] : 0), 0) / twoHandFrames.length
      );
      const isOpen2 = avgExt2[1] > 0.72 && avgExt2[2] > 0.72 && avgExt2[3] > 0.72;
      const isFist2 = avgExt2[1] < 0.56 && avgExt2[2] < 0.56 && avgExt2[3] < 0.56;

      const deltaSep = fEnd.wristSeparation - fStart.wristSeparation;
      const minSep = Math.min(...twoHandFrames.map(f => f.wristSeparation));
      const maxSep = Math.max(...twoHandFrames.map(f => f.wristSeparation));

      // 1. WELCOME: Both open hands sweeping inward together
      if (isOpen1 && isOpen2 && deltaSep < -0.55 && maxSep > 1.7) {
        return { label: 'Welcome', confidence: 93, motionType: 'Inward Sweep Motion' };
      }

      // 2. EXPLAIN / HOW / WHAT: Both open hands moving outward or alternating
      if (isOpen1 && isOpen2 && (deltaSep > 0.55 || xReversals >= 1) && minSep > 1.35) {
        return { label: 'What', confidence: 91, motionType: 'Dual Open-Palm Motion' };
      }

      // 3. MORNING: One hand rising upward steadily while second hand stays steady
      if (isOpen1 && isOpen2 && netDy < -0.55 && Math.abs(netDx) < 0.6) {
        return { label: 'Morning', confidence: 91, motionType: 'Rising Sun Motion' };
      }

      // 4. WORK / JOB: Two fists oscillating vertically near each other
      if (isFist1 && isFist2 && minSep < 1.8 && (yReversals >= 1 || yRange > 0.35)) {
        return { label: 'Work', confidence: 92, motionType: 'Dual-Fist Work Motion' };
      }

      // 5. HELP: One fist + one open palm lifting upward together
      if (((isFist1 && isOpen2) || (isOpen1 && isFist2)) && netDy < -0.38) {
        return { label: 'Help', confidence: 92, motionType: 'Upward Support Motion' };
      }

      // 6. PROJECT / MEETING: Curved/open hands closing toward center
      if (deltaSep < -0.45 && fEnd.wristSeparation < 1.3) {
        return { label: 'Meeting', confidence: 89, motionType: 'Hands Converging Motion' };
      }
    }

    // ================= 1-HAND DYNAMIC MOTION SIGNS =================
    // 1. HELLO / WAVE: Open hand oscillating horizontally (>= 2 reversals or brisk lateral wave)
    if (isOpen1 && xReversals >= 2 && xRange > 0.42) {
      return { label: 'Hello', confidence: 96, motionType: 'Wave Motion' };
    }

    // 2. PLEASE: Open hand circular movement across chest (both X & Y travel with reversals)
    if (isOpen1 && xRange > 0.38 && yRange > 0.35 && (xReversals >= 1 && yReversals >= 1)) {
      return { label: 'Please', confidence: 91, motionType: 'Circular Chest Motion' };
    }

    // 3. THANK YOU: Flat open hand arcing downward/forward (clear +Y downward arc)
    if (isOpen1 && netDy > 0.58 && yRange > 0.55 && yReversals === 0) {
      return { label: 'Thank you', confidence: 92, motionType: 'Forward Arc Motion' };
    }

    // 4. SORRY: Closed fist making circular chest motion
    if (isFist1 && xRange > 0.32 && yRange > 0.32 && (xReversals >= 1 || yReversals >= 1)) {
      return { label: 'Sorry', confidence: 90, motionType: 'Circular Fist Motion' };
    }

    // 5. YES: Closed fist nodding up & down clearly
    if (isFist1 && yReversals >= 2 && yRange > 0.32) {
      return { label: 'Yes', confidence: 93, motionType: 'Nodding Fist Motion' };
    }

    // 6. NO: Two fingers shaking sideways or snapping
    if (isTwoFingers1 && xReversals >= 2 && xRange > 0.35) {
      return { label: 'No', confidence: 91, motionType: 'Sideways Shake Motion' };
    }

    // 7. GOODBYE: Open hand raised oscillating slowly
    if (isOpen1 && xReversals === 1 && xRange > 0.65) {
      return { label: 'Goodbye', confidence: 88, motionType: 'Parting Wave Motion' };
    }

    return null;
  }
}

export const temporalRecognizer = new TemporalMotionRecognizer();

// ===================== ISL GLOSS -> FLUENT ENGLISH SENTENCE DECODER =====================

const EXACT_SENTENCE_MAP: Record<string, string> = {
  'HELLO': 'Hello!',
  'NAMASTE': 'Namaste, hello!',
  'GOOD': 'Good.',
  'GOOD MORNING': 'Good morning!',
  'MORNING GOOD': 'Good morning!',
  'GOOD EVENING': 'Good evening!',
  'THANK YOU': 'Thank you!',
  'THANKS': 'Thank you!',
  'HOW YOU': 'How are you?',
  'YOU HOW': 'How are you?',
  'HELLO HOW YOU': 'Hello, how are you?',
  'HELLO YOU HOW': 'Hello, how are you?',
  'WHAT YOU DO': 'What are you doing?',
  'YOU DO WHAT': 'What are you doing?',
  'YOU WHAT': 'What are you doing?',
  'WHAT WORK': 'What kind of job do you do?',
  'WORK WHAT': 'What kind of job do you do?',
  'YOU WORK WHAT': 'What kind of job do you do?',
  'YOU JOB WHAT': 'What kind of job do you do?',
  'JOB WHAT': 'What kind of job do you do?',
  'WHY PROJECT IMPORTANT': 'Why is this project important?',
  'PROJECT IMPORTANT WHY': 'Why is this project important?',
  'THIS PROJECT IMPORTANT WHY': 'Why is this project important?',
  'PROJECT WORK': 'We are working on the project.',
  'MEETING WHEN': 'When is the next meeting?',
  'WHEN MEETING': 'When is the meeting?',
  'PLEASE HELP': 'Please help me.',
  'HELP PLEASE': 'Please help me.',
  'I FINE': 'I am doing fine.',
  'YES GOOD': 'Yes, that is good.',
  'NO SORRY': 'No, sorry.',
  'I LOVE YOU': 'I love you.',
  'WELCOME': 'You are welcome!',
  'HELLO WELCOME': 'Hello and welcome!',
  'GOODBYE': 'Goodbye, see you later!',
  'NICE MEET YOU': 'Nice to meet you!',
};

/**
 * Reconstructs a natural English sentence from recognized ISL sign tokens (words & letters).
 */
export function reconstructEnglishSentence(rawTokens: string[]): string {
  if (!rawTokens || rawTokens.length === 0) return '';

  // Clean normalized tokens (strip "(5)" helper tags, uppercase for grammar lookup)
  const cleanDisplay: string[] = [];
  const normUpper: string[] = [];

  for (const tok of rawTokens) {
    const cleaned = tok.replace(/\s*\(5\)$/i, '').replace(/\s*\/\s*V$/i, 'V').trim();
    if (!cleaned) continue;
    // Deduplicate immediate accidental repeat of same word
    if (normUpper.length > 0 && normUpper[normUpper.length - 1] === cleaned.toUpperCase() && cleaned.length > 1) {
      continue;
    }
    cleanDisplay.push(cleaned);
    normUpper.push(cleaned.toUpperCase());
  }

  if (normUpper.length === 0) return '';

  // 1. Check direct natural sentence pattern matches
  const joined = normUpper.join(' ');
  if (EXACT_SENTENCE_MAP[joined]) {
    return EXACT_SENTENCE_MAP[joined];
  }

  // Check trailing 2-3 token patterns at the end or full phrase
  for (const [pattern, english] of Object.entries(EXACT_SENTENCE_MAP)) {
    if (joined === pattern) return english;
  }

  // 2. Merge consecutive single-character fingerspelled tokens into words (e.g. ['H','I'] -> 'HI')
  const mergedWords: string[] = [];
  let charAcc = '';
  for (const t of cleanDisplay) {
    if (t.length === 1 && /^[A-Za-z0-9]$/.test(t)) {
      charAcc += t;
    } else {
      if (charAcc) {
        mergedWords.push(charAcc);
        charAcc = '';
      }
      mergedWords.push(t);
    }
  }
  if (charAcc) mergedWords.push(charAcc);

  // 3. Apply clean ISL -> English grammatical smoothing
  const upperMerged = mergedWords.map(w => w.toUpperCase());
  if (upperMerged.includes('WHAT') && upperMerged.includes('YOU') && upperMerged.includes('WORK')) {
    return 'What kind of job do you do?';
  }
  if (upperMerged.includes('WHAT') && upperMerged.includes('YOU')) {
    return 'What are you doing?';
  }
  if (upperMerged.includes('HOW') && upperMerged.includes('YOU')) {
    return 'How are you?';
  }
  if (upperMerged.includes('WHY') && (upperMerged.includes('PROJECT') || upperMerged.includes('IMPORTANT'))) {
    return 'Why is this project important?';
  }

  // Default readable sentence capitalization + punctuation
  const rawJoined = mergedWords.join(' ').trim();
  if (!rawJoined) return '';
  const capitalized = rawJoined.charAt(0).toUpperCase() + rawJoined.slice(1);
  const endsWithWH = ['WHAT', 'HOW', 'WHY', 'WHEN', 'WHERE', 'WHO'].some(w => upperMerged.includes(w));
  return endsWithWH ? `${capitalized}?` : capitalized;
}

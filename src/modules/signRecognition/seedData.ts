import { SignSample } from '../../types';

/**
 * Creates a normalized 63-element landmark vector from 21 points
 */
function createSingleHandVector(fingerStates: [boolean, boolean, boolean, boolean, boolean]): number[] {
  // [thumb, index, middle, ring, pinky]
  const [thumb, index, middle, ring, pinky] = fingerStates;
  
  // Base 21 points relative to wrist (0, 0, 0), normalized scale = 1.0 (wrist to middle MCP)
  const pts: [number, number, number][] = [
    [0.0, 0.0, 0.0],       // 0: Wrist
    [-0.3, -0.2, 0.0],     // 1: Thumb CMC
    [-0.5, -0.4, 0.0],     // 2: Thumb MCP
    [-0.65, -0.6, 0.0],    // 3: Thumb IP
    thumb ? [-0.85, -0.85, 0.0] : [-0.35, -0.4, 0.1], // 4: Thumb TIP (extended vs tucked)
    [-0.35, -1.0, 0.0],    // 5: Index MCP
    [-0.38, -1.4, 0.0],    // 6: Index PIP
    [-0.4, -1.7, 0.0],     // 7: Index DIP
    index ? [-0.42, -2.1, 0.0] : [-0.35, -0.9, 0.2], // 8: Index TIP
    [0.0, -1.0, 0.0],      // 9: Middle MCP (reference distance = 1.0)
    [0.0, -1.45, 0.0],     // 10: Middle PIP
    [0.0, -1.8, 0.0],      // 11: Middle DIP
    middle ? [0.0, -2.2, 0.0] : [0.0, -0.9, 0.2],    // 12: Middle TIP
    [0.32, -0.95, 0.0],    // 13: Ring MCP
    [0.35, -1.35, 0.0],    // 14: Ring PIP
    [0.38, -1.7, 0.0],     // 15: Ring DIP
    ring ? [0.4, -2.05, 0.0] : [0.32, -0.85, 0.2],   // 16: Ring TIP
    [0.6, -0.85, 0.0],     // 17: Pinky MCP
    [0.68, -1.2, 0.0],     // 18: Pinky PIP
    [0.72, -1.5, 0.0],     // 19: Pinky DIP
    pinky ? [0.75, -1.8, 0.0] : [0.6, -0.8, 0.2],    // 20: Pinky TIP
  ];

  const flat: number[] = [];
  for (const p of pts) {
    flat.push(p[0], p[1], p[2]);
  }
  return flat;
}

// Open hand: all 5 fingers extended (Hello / Namaste / Goodbye)
const openHandVector = createSingleHandVector([true, true, true, true, true]);

// Closed fist: all 5 fingers curled (Yes / Affirmative)
const fistVector = createSingleHandVector([false, false, false, false, false]);

// Index point: only index extended (I Understand / One / Attention)
const indexPointVector = createSingleHandVector([false, true, false, false, false]);

// Victory / Peace: index & middle extended (Two / Discuss)
const victoryVector = createSingleHandVector([false, true, true, false, false]);

// Thumbs up: thumb extended, others curled (Good / Good Morning)
const thumbsUpVector = createSingleHandVector([true, false, false, false, false]);

// Open palm flat angled (Thank you)
const thankYouVector = createSingleHandVector([true, true, true, true, false]);

export const SEED_SIGN_SAMPLES: SignSample[] = [
  {
    id: 'seed_hello_1',
    label: 'Hello',
    timestamp: 1700000001000,
    features: openHandVector,
    handsCount: 1
  },
  {
    id: 'seed_goodbye_1',
    label: 'Goodbye',
    timestamp: 1700000002000,
    features: openHandVector.map((v, i) => i % 3 === 0 ? v + 0.15 : v), // slight angle variation
    handsCount: 1
  },
  {
    id: 'seed_thankyou_1',
    label: 'Thank you',
    timestamp: 1700000003000,
    features: thankYouVector,
    handsCount: 1
  },
  {
    id: 'seed_yes_1',
    label: 'Yes',
    timestamp: 1700000004000,
    features: fistVector,
    handsCount: 1
  },
  {
    id: 'seed_understand_1',
    label: 'I understand',
    timestamp: 1700000005000,
    features: indexPointVector,
    handsCount: 1
  },
  {
    id: 'seed_good_morning_1',
    label: 'Good morning',
    timestamp: 1700000006000,
    features: thumbsUpVector,
    handsCount: 1
  },
  {
    id: 'seed_discuss_1',
    label: 'Please explain',
    timestamp: 1700000007000,
    features: victoryVector,
    handsCount: 1
  },
  // Dual hand signs: Welcome (two open hands)
  {
    id: 'seed_welcome_dual',
    label: 'Welcome',
    timestamp: 1700000008000,
    features: [...openHandVector, ...openHandVector],
    handsCount: 2
  },
  // Dual hand signs: Meeting (open hand + fist or open + open)
  {
    id: 'seed_meeting_dual',
    label: 'We need to discuss the project',
    timestamp: 1700000009000,
    features: [...openHandVector, ...victoryVector],
    handsCount: 2
  }
];

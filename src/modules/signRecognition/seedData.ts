import { SignSample } from '../../types';

/**
 * Creates a normalized 63-element landmark vector from 21 points
 * fingerStates: [thumb, index, middle, ring, pinky]
 */
function createHandVector(
  fingerStates: [boolean, boolean, boolean, boolean, boolean],
  modifiers?: {
    thumbAcross?: boolean;
    fistTight?: boolean;
    pinch?: boolean;
    spread?: number;
    wristTiltY?: number;
    zOffset?: number;
  }
): number[] {
  const [thumb, index, middle, ring, pinky] = fingerStates;
  const spread = modifiers?.spread ?? 1.0;
  const tiltY = modifiers?.wristTiltY ?? 0.0;
  const zOff = modifiers?.zOffset ?? 0.0;

  // 21 points standard MediaPipe Hand Topology relative to wrist (0, 0, 0)
  const pts: [number, number, number][] = [
    [0.0, 0.0 + tiltY, 0.0 + zOff],                      // 0: Wrist
    [-0.3 * spread, -0.2, 0.0],                          // 1: Thumb CMC
    [-0.5 * spread, -0.4, 0.0],                          // 2: Thumb MCP
    [-0.65 * spread, -0.6, 0.0],                         // 3: Thumb IP
    thumb 
      ? [-0.85 * spread, -0.85, 0.0]                     // 4: Thumb TIP (extended)
      : modifiers?.thumbAcross 
        ? [0.1, -0.6, 0.15]                              // across fingers (A, S, T, M, N)
        : modifiers?.pinch
          ? [-0.25, -0.85, 0.1]                          // pinched with index
          : [-0.35, -0.4, 0.1],                          // tucked by side
    
    [-0.35 * spread, -1.0, 0.0],                         // 5: Index MCP
    [-0.38 * spread, -1.4, 0.0],                         // 6: Index PIP
    [-0.4 * spread, -1.7, 0.0],                          // 7: Index DIP
    index 
      ? [-0.42 * spread, -2.1, 0.0]                      // 8: Index TIP (extended)
      : modifiers?.pinch
        ? [-0.25, -0.9, 0.1]
        : [-0.35, -0.9, 0.2],                            // curled
    
    [0.0, -1.0, 0.0],                                    // 9: Middle MCP
    [0.0, -1.45, 0.0],                                   // 10: Middle PIP
    [0.0, -1.8, 0.0],                                    // 11: Middle DIP
    middle ? [0.0, -2.2, 0.0] : [0.0, -0.9, 0.2],        // 12: Middle TIP

    [0.32 * spread, -0.95, 0.0],                         // 13: Ring MCP
    [0.35 * spread, -1.35, 0.0],                         // 14: Ring PIP
    [0.38 * spread, -1.7, 0.0],                          // 15: Ring DIP
    ring ? [0.4 * spread, -2.05, 0.0] : [0.32, -0.85, 0.2], // 16: Ring TIP

    [0.6 * spread, -0.85, 0.0],                          // 17: Pinky MCP
    [0.68 * spread, -1.2, 0.0],                          // 18: Pinky PIP
    [0.72 * spread, -1.5, 0.0],                          // 19: Pinky DIP
    pinky ? [0.75 * spread, -1.8, 0.0] : [0.6, -0.8, 0.2] // 20: Pinky TIP
  ];

  const flat: number[] = [];
  for (const p of pts) {
    flat.push(Number(p[0].toFixed(4)), Number(p[1].toFixed(4)), Number(p[2].toFixed(4)));
  }
  return flat;
}

// Add variations for robust KNN matching
function addVariations(baseVec: number[], count: number = 3): number[][] {
  const result: number[][] = [baseVec];
  for (let i = 1; i < count; i++) {
    const noisy = baseVec.map((val, idx) => {
      // Don't add noise to wrist point (0, 1, 2)
      if (idx < 3) return val;
      const jitter = (Math.sin(idx * 7.3 + i * 3.1) * 0.025);
      return Number((val + jitter).toFixed(4));
    });
    result.push(noisy);
  }
  return result;
}

// Pre-compute distinctive vectors for the sign language dictionary
const GESTURE_VECTORS: Record<string, number[]> = {
  // Common Phrases
  'Hello': createHandVector([true, true, true, true, true], { spread: 1.1 }),
  'Goodbye': createHandVector([true, true, true, true, true], { spread: 0.9, wristTiltY: -0.1 }),
  'Thank You': createHandVector([true, true, true, true, false], { spread: 1.0 }),
  'Good Morning': createHandVector([true, false, false, false, false]), // Thumbs up
  'Yes': createHandVector([false, false, false, false, false], { fistTight: true }), // Fist
  'No': createHandVector([true, true, true, false, false], { pinch: true }), // Index+Middle snap to thumb
  'I Understand': createHandVector([false, true, false, false, false], { wristTiltY: -0.2 }),
  'Please Explain': createHandVector([true, true, true, true, true], { wristTiltY: 0.2 }),
  'Best of Luck': createHandVector([true, false, false, false, false], { spread: 1.2 }), // Thumbs up
  'Like': createHandVector([true, false, false, false, false]),
  'Love': createHandVector([true, true, false, false, true]), // ILY sign: Thumb + Index + Pinky
  'I love you': createHandVector([true, true, false, false, true]), // Standard ASL/ISL ILY
  'You': createHandVector([false, true, false, false, false]), // Pointing at person
  'I/Me': createHandVector([false, true, false, false, false], { wristTiltY: 0.3 }), // Pointing inward
  'Remember': createHandVector([false, true, false, false, false], { wristTiltY: -0.4 }),

  // Numbers 0 to 9
  '0': createHandVector([true, true, true, true, true], { pinch: true }), // O shape
  '1': createHandVector([false, true, false, false, false]), // Index up
  '2': createHandVector([false, true, true, false, false]), // Index + Middle (V)
  '3': createHandVector([true, true, true, false, false]), // Thumb + Index + Middle
  '4': createHandVector([false, true, true, true, true]), // 4 fingers up, thumb tucked
  '5': createHandVector([true, true, true, true, true]), // Open hand 5 fingers
  '6': createHandVector([false, true, true, true, false]), // Pinky touched to thumb, 3 up
  '7': createHandVector([false, true, true, false, true]), // Ring touched to thumb
  '8': createHandVector([false, true, false, true, true]), // Middle touched to thumb
  '9': createHandVector([false, false, true, true, true]), // Index touched to thumb

  // Alphabets A to Z
  'A': createHandVector([false, false, false, false, false], { thumbAcross: true }),
  'B': createHandVector([false, true, true, true, true], { thumbAcross: true }),
  'C': createHandVector([true, true, true, true, true], { spread: 0.5, wristTiltY: 0.1 }), // curved C
  'D': createHandVector([false, true, false, false, false], { pinch: true }), // index up, others pinch
  'E': createHandVector([false, false, false, false, false], { wristTiltY: 0.15 }), // bent curled
  'F': createHandVector([false, false, true, true, true], { pinch: true }), // OK sign: index+thumb circle, 3 up
  'G': createHandVector([true, true, false, false, false], { spread: 0.4 }), // index & thumb parallel
  'H': createHandVector([false, true, true, false, false], { spread: 0.3, wristTiltY: 0.1 }), // horizontal 2
  'I': createHandVector([false, false, false, false, true]), // pinky only
  'J': createHandVector([false, false, false, false, true], { wristTiltY: -0.2 }),
  'K': createHandVector([true, true, true, false, false], { spread: 0.7 }),
  'L': createHandVector([true, true, false, false, false], { spread: 1.4 }), // L-shape: thumb + index 90 deg
  'M': createHandVector([false, false, false, false, false], { thumbAcross: true, wristTiltY: 0.1 }),
  'N': createHandVector([false, false, false, false, false], { thumbAcross: true, wristTiltY: 0.05 }),
  'O': createHandVector([true, true, true, true, true], { pinch: true }),
  'P': createHandVector([true, true, true, false, false], { wristTiltY: 0.4 }), // K pointing down
  'Q': createHandVector([true, true, false, false, false], { wristTiltY: 0.4 }), // G pointing down
  'R': createHandVector([false, true, true, false, false], { spread: 0.1 }), // crossed fingers
  'S': createHandVector([false, false, false, false, false], { thumbAcross: true }),
  'T': createHandVector([false, false, false, false, false], { thumbAcross: true, spread: 0.8 }),
  'U': createHandVector([false, true, true, false, false], { spread: 0.2 }), // index+middle together
  'V': createHandVector([false, true, true, false, false], { spread: 1.2 }), // V shape separated
  'W': createHandVector([false, true, true, true, false], { spread: 1.1 }), // W: 3 fingers up
  'X': createHandVector([false, true, false, false, false], { pinch: false, wristTiltY: 0.2 }), // bent index
  'Y': createHandVector([true, false, false, false, true], { spread: 1.5 }), // Shaka: thumb + pinky
  'Z': createHandVector([false, true, false, false, false], { wristTiltY: -0.3 })
};

export const SEED_SIGN_SAMPLES: SignSample[] = [];

let idCounter = 1;
for (const [label, vec] of Object.entries(GESTURE_VECTORS)) {
  const variations = addVariations(vec, 4); // 4 variations per sign = 170+ total training samples
  variations.forEach((v, idx) => {
    SEED_SIGN_SAMPLES.push({
      id: `seed_${label.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${idx + 1}`,
      label: label,
      timestamp: 1700000000000 + (idCounter++ * 1000),
      features: v,
      handsCount: 1
    });
  });
}

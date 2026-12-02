export interface Landmark {
  x: number;
  y: number;
  z: number;
}

export interface HandData {
  landmarks: Landmark[];
  handedness: 'Left' | 'Right';
  score: number;
}

export interface HandDetectionResult {
  hands: HandData[];
  leftHandDetected: boolean;
  rightHandDetected: boolean;
  bothHandsDetected: boolean;
  handCount: number;
}

export interface SignSample {
  id: string;
  label: string;
  timestamp: number;
  features: number[]; // Normalized vector (63 or 126 elements)
  handsCount: number;
}

export interface RecognitionResult {
  label: string;
  confidence: number;
  distance: number;
  isKnown: boolean;
  motionType?: string;
  matchedSampleId?: string;
}

export type DictionaryCategory = 
  | 'Greetings' 
  | 'Business communication' 
  | 'Meetings' 
  | 'Numbers' 
  | 'Common expressions' 
  | 'Professional communication'
  | 'Pronouns'
  | 'Responses'
  | 'Alphabet (Finger Spelling)';

export interface DictionaryEntry {
  id: string;
  phrase: string;
  label: string;
  category: DictionaryCategory | string;
  videoUrl?: string;
  isVerifiedAvailable: boolean;
  description: string;
  grammarNote?: string;
}

export interface ConversationMessage {
  id: string;
  sender: 'client' | 'hearing' | 'system';
  senderName: string;
  text: string;
  signLabel?: string;
  matchedDictionaryId?: string;
  timestamp: number;
  isSpoken?: boolean;
}

export interface AppDeviceStatus {
  cameraActive: boolean;
  micActive: boolean;
  handsDetectedCount: number;
  leftHandActive: boolean;
  rightHandActive: boolean;
  ttsAvailable: boolean;
  sttAvailable: boolean;
  mediaPipeReady: boolean;
}

export type ActivePage = 
  | 'dashboard'
  | 'meeting'
  | 'recognition'
  | 'sign-to-speech'
  | 'speech-to-text'
  | 'text-to-sign'
  | 'dictionary'
  | 'about';

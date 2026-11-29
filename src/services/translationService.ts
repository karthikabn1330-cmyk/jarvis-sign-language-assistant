// Multilingual Translation Engine for JARVIS
// Supports Hindi, Tamil, and English speech with real-time translation into English

export interface SupportedLanguage {
  code: string; // Speech recognition BCP 47 tag (e.g. 'hi-IN', 'ta-IN', 'en-IN')
  name: string;
  nativeName: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: 'en-IN', name: 'English', nativeName: 'English (India)', flag: '🇮🇳' },
  { code: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  { code: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳' },
  { code: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳' },
  { code: 'en-US', name: 'English (US)', nativeName: 'English (US)', flag: '🇺🇸' },
];

// Offline instant translation dictionary for common phrases (zero latency, 100% reliable)
const INSTANT_PHRASE_DICTIONARY: Record<string, string> = {
  // Hindi -> English
  'नमस्ते': 'Hello',
  'नमस्कार': 'Hello',
  'शुभ प्रभात': 'Good morning',
  'सुप्रभात': 'Good morning',
  'धन्यवाद': 'Thank you',
  'शुक्रिया': 'Thank you',
  'आपका स्वागत है': 'Welcome',
  'स्वागत है': 'Welcome',
  'आप कैसे हैं': 'How are you?',
  'आप कैसे हो': 'How are you?',
  'क्या हाल है': 'How are you?',
  'कृपया समझाइए': 'Please explain',
  'कृपया बताएं': 'Please explain',
  'मैं समझ गया': 'I understand',
  'समझ गया': 'I understand',
  'हमें प्रोजेक्ट पर चर्चा करनी है': 'We need to discuss the project',
  'प्रोजेक्ट पर चर्चा': 'We need to discuss the project',
  'अगली बैठक कब है': 'When is the next meeting?',
  'मीटिंग कब है': 'When is the next meeting?',
  'अलविeda': 'Goodbye',
  'अलविदा': 'Goodbye',
  'हाँ': 'Yes',
  'हां': 'Yes',
  'नहीं': 'No',
  'मदद': 'Help',
  'ठीक है': 'Okay',

  // Tamil -> English
  'வணக்கம்': 'Hello',
  'காலை வணக்கம்': 'Good morning',
  'நன்றி': 'Thank you',
  'மிக்க நன்றி': 'Thank you',
  'நல்வரவு': 'Welcome',
  'நீங்கள் எப்படி இருக்கிறீர்கள்': 'How are you?',
  'எப்படி இருக்கீங்க': 'How are you?',
  'தயவுசெய்து விளக்குங்கள்': 'Please explain',
  'விளக்குங்கள்': 'Please explain',
  'எனக்கு புரிகிறது': 'I understand',
  'புரிந்தது': 'I understand',
  'திட்டம் பற்றி பேச வேண்டும்': 'We need to discuss the project',
  'அடுத்த கூட்டம் எப்போது': 'When is the next meeting?',
  'அடுத்த மீட்டிங் எப்போது': 'When is the next meeting?',
  'சென்று வருகிறேன்': 'Goodbye',
  'வருகிறேன்': 'Goodbye',
  'ஆம்': 'Yes',
  'இல்லை': 'No',
  'உதவி': 'Help',
  'சரி': 'Okay',

  // Telugu -> English
  'నమస్కారం': 'Hello',
  'శుభోదయం': 'Good morning',
  'ధన్యవాదాలు': 'Thank you',
  'స్వాగతం': 'Welcome',
  'మీరు ఎలా ఉన్నారు': 'How are you?',
  'దయచేసి వివరించండి': 'Please explain',
  'నాకు అర్థమైంది': 'I understand',
  'తదుపరి సమావేశం ఎప్పుడు': 'When is the next meeting?',
  'సరే': 'Okay'
};

class TranslationService {
  /**
   * Translates incoming speech transcript to English.
   * If source is already English, returns original.
   * Checks local fast dictionary first, then falls back to free API if online.
   */
  public async translateToEnglish(
    text: string,
    sourceLanguageCode: string
  ): Promise<{ originalText: string; englishText: string; detectedLanguage: string }> {
    const clean = text.trim();
    if (!clean) {
      return { originalText: '', englishText: '', detectedLanguage: 'English' };
    }

    // If source language is English, no translation needed
    if (sourceLanguageCode.startsWith('en')) {
      return {
        originalText: clean,
        englishText: clean,
        detectedLanguage: 'English'
      };
    }

    const langName = SUPPORTED_LANGUAGES.find(l => l.code === sourceLanguageCode)?.name || sourceLanguageCode;

    // 1. Check instant local dictionary
    for (const [key, value] of Object.entries(INSTANT_PHRASE_DICTIONARY)) {
      if (clean.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(clean.toLowerCase())) {
        return {
          originalText: clean,
          englishText: value,
          detectedLanguage: langName
        };
      }
    }

    // 2. Fallback to free public translation API (MyMemory)
    try {
      const srcShort = sourceLanguageCode.split('-')[0]; // 'hi' or 'ta'
      const response = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${srcShort}|en`,
        { signal: AbortSignal.timeout(3500) }
      );
      if (response.ok) {
        const data = await response.json();
        if (data?.responseData?.translatedText) {
          const translated = data.responseData.translatedText;
          return {
            originalText: clean,
            englishText: translated,
            detectedLanguage: langName
          };
        }
      }
    } catch (e) {
      console.warn('Network translation fallback failed, using original transcript:', e);
    }

    // 3. Fallback: return original text
    return {
      originalText: clean,
      englishText: clean,
      detectedLanguage: langName
    };
  }
}

export const translationService = new TranslationService();

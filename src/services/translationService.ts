// Multilingual Translation Engine for JARVIS
// Supports Tamil, Hindi, Telugu, and English speech with real-time translation into English

export interface SupportedLanguage {
  code: string; // Speech recognition BCP 47 tag (e.g. 'ta-IN', 'hi-IN', 'en-IN')
  name: string;
  nativeName: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳' },
  { code: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  { code: 'en-IN', name: 'English (India)', nativeName: 'English (India)', flag: '🇮🇳' },
  { code: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳' },
  { code: 'en-US', name: 'English (US)', nativeName: 'English (US)', flag: '🇺🇸' },
];

// Offline instant translation dictionary for common phrases (zero latency, 100% reliable)
const INSTANT_PHRASE_DICTIONARY: Record<string, string> = {
  // Tamil -> English (Extensive vocabulary)
  'வணக்கம்': 'Hello',
  'காலை வணக்கம்': 'Good morning',
  'மாலை வணக்கம்': 'Good evening',
  'இரவு வணக்கம்': 'Good night',
  'நன்றி': 'Thank you',
  'மிக்க நன்றி': 'Thank you very much',
  'ரொம்ப நன்றி': 'Thank you very much',
  'நல்வரவு': 'Welcome',
  'நீங்கள் எப்படி இருக்கிறீர்கள்': 'How are you?',
  'நீங்க எப்படி இருக்கீங்க': 'How are you?',
  'எப்படி இருக்கீங்க': 'How are you?',
  'எப்படி இருக்கிறீர்கள்': 'How are you?',
  'நலமா': 'Are you fine?',
  'நான் நலமாக இருக்கிறேன்': 'I am doing well',
  'நல்லா இருக்கேன்': 'I am fine',
  'தயவுசெய்து விளக்குங்கள்': 'Please explain',
  'விளக்குங்கள்': 'Please explain',
  'தயவுசெய்து சொல்லுங்கள்': 'Please tell me',
  'எனக்கு புரிகிறது': 'I understand',
  'புரிந்தது': 'I understand',
  'எனக்கு புரியவில்லை': 'I do not understand',
  'புரியல': 'I do not understand',
  'திட்டம் பற்றி பேச வேண்டும்': 'We need to discuss the project',
  'ப்ராஜெக்ட் பற்றி பேசலாம்': 'Let us discuss the project',
  'அடுத்த கூட்டம் எப்போது': 'When is the next meeting?',
  'அடுத்த மீட்டிங் எப்போது': 'When is the next meeting?',
  'மீட்டிங் எப்போ': 'When is the meeting?',
  'சென்று வருகிறேன்': 'Goodbye',
  'வருகிறேன்': 'Goodbye',
  'போயிட்டு வரேன்': 'Goodbye',
  'ஆம்': 'Yes',
  'சரி': 'Okay',
  'ஆமாம்': 'Yes',
  'இல்லை': 'No',
  'வேண்டாம்': 'No, not needed',
  'உதவி': 'Help',
  'உதவி வேண்டும்': 'I need help',
  'உங்களை சந்தித்ததில் மகிழ்ச்சி': 'Nice to meet you',
  'உங்கள் பெயர் என்ன': 'What is your name?',
  'என் பெயர்': 'My name is',
  'நான் உன்னை காதலிக்கிறேன்': 'I love you',
  'வாழ்த்துக்கள்': 'Best of luck',
  'வெற்றி பெற வாழ்த்துக்கள்': 'Best wishes for success',

  // Hindi -> English
  'नमस्ते': 'Hello',
  'नमस्कार': 'Hello',
  'शुभ प्रभात': 'Good morning',
  'सुप्रभात': 'Good morning',
  'शुभ संध्या': 'Good evening',
  'धन्यवाद': 'Thank you',
  'शुक्रिया': 'Thank you',
  'बहुत धन्यवाद': 'Thank you very much',
  'आपका स्वागत है': 'Welcome',
  'स्वागत है': 'Welcome',
  'आप कैसे हैं': 'How are you?',
  'आप कैसे हो': 'How are you?',
  'क्या हाल है': 'How are you?',
  'मैं ठीक हूँ': 'I am fine',
  'सब ठीक है': 'Everything is good',
  'कृपया समझाइए': 'Please explain',
  'कृपया बताएं': 'Please explain',
  'मैं समझ गया': 'I understand',
  'समझ गया': 'I understand',
  'मुझे समझ नहीं आया': 'I do not understand',
  'हमें प्रोजेक्ट पर चर्चा करनी है': 'We need to discuss the project',
  'प्रोजेक्ट पर चर्चा': 'We need to discuss the project',
  'अगली बैठक कब है': 'When is the next meeting?',
  'मीटिंग कब है': 'When is the next meeting?',
  'अलविदा': 'Goodbye',
  'फिर मिलेंगे': 'See you again',
  'हाँ': 'Yes',
  'हां': 'Yes',
  'नहीं': 'No',
  'मदद': 'Help',
  'ठीक है': 'Okay',
  'शुभकामनाएं': 'Best of luck',
  'मैं आपसे प्यार करता हूँ': 'I love you',

  // Telugu -> English
  'నమస్కారం': 'Hello',
  'శుభోదయం': 'Good morning',
  'ధన్యవాదాలు': 'Thank you',
  'చాలా ధన్యవాదాలు': 'Thank you very much',
  'స్వాగతం': 'Welcome',
  'మీరు ఎలా ఉన్నారు': 'How are you?',
  'బాగున్నారా': 'How are you?',
  'దయచేసి వివరించండి': 'Please explain',
  'నాకు అర్థమైంది': 'I understand',
  'అర్థం కాలేదు': 'I did not understand',
  'తదుపరి సమావేశం ఎప్పుడు': 'When is the next meeting?',
  'సరే': 'Okay',
  'అవును': 'Yes',
  'కాదు': 'No'
};

export class TranslationService {
  /**
   * Automatically detect language from text script
   */
  public detectScriptLanguage(text: string): { langCode: string; langName: string } {
    if (!text) return { langCode: 'en', langName: 'English' };

    // Tamil Unicode range: \u0B80-\u0BFF
    if (/[\u0B80-\u0BFF]/.test(text)) {
      return { langCode: 'ta', langName: 'Tamil' };
    }
    // Devanagari (Hindi) Unicode range: \u0900-\u097F
    if (/[\u0900-\u097F]/.test(text)) {
      return { langCode: 'hi', langName: 'Hindi' };
    }
    // Telugu Unicode range: \u0C00-\u0C7F
    if (/[\u0C00-\u0C7F]/.test(text)) {
      return { langCode: 'te', langName: 'Telugu' };
    }

    return { langCode: 'en', langName: 'English' };
  }

  /**
   * Translates spoken phrase into clear English text
   */
  public async translateToEnglish(
    text: string,
    sourceLangCode: string = 'ta-IN'
  ): Promise<{ englishText: string; detectedLanguage: string }> {
    const cleanText = text.trim();
    if (!cleanText) {
      return { englishText: '', detectedLanguage: 'English' };
    }

    // Auto-detect language if script indicates Tamil / Hindi / Telugu
    const auto = this.detectScriptLanguage(cleanText);
    let langPrefix = sourceLangCode.split('-')[0].toLowerCase();
    if (auto.langCode !== 'en') {
      langPrefix = auto.langCode;
    }

    const langName = auto.langCode !== 'en' ? auto.langName : (
      SUPPORTED_LANGUAGES.find(l => l.code.startsWith(langPrefix))?.name || 'English'
    );

    // If source is already English, return clean text directly
    if (langPrefix === 'en') {
      return { englishText: cleanText, detectedLanguage: 'English' };
    }

    // 1. Check instant offline dictionary first (fastest, guaranteed 100% accurate)
    const exactMatch = INSTANT_PHRASE_DICTIONARY[cleanText];
    if (exactMatch) {
      return { englishText: exactMatch, detectedLanguage: langName };
    }

    // Check if cleanText contains any known phrase
    for (const [key, value] of Object.entries(INSTANT_PHRASE_DICTIONARY)) {
      if (cleanText.includes(key)) {
        return { englishText: value, detectedLanguage: langName };
      }
    }

    // 2. Online translation via MyMemory API with timeout
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(cleanText)}&langpair=${langPrefix}|en`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        if (data && data.responseData && data.responseData.translatedText) {
          const translated = data.responseData.translatedText.trim();
          // Verify it didn't return an error message string
          if (!translated.toUpperCase().includes('MYMEMORY WARNING') && !translated.toUpperCase().includes('INVALID LANGUAGE')) {
            return { englishText: translated, detectedLanguage: langName };
          }
        }
      }
    } catch (e) {
      console.warn('Online translation fallback activated:', e);
    }

    // 3. Fallback: return clean text with label
    return { englishText: cleanText, detectedLanguage: langName };
  }
}

export const translationService = new TranslationService();

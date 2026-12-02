// Bidirectional Multilingual Translation & Phonetic Transliteration Engine for JARVIS
// Supports Tamil, Hindi, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, English, Spanish, French
// Provides both target-language translation AND English-alphabet transliteration (Romanization) underneath.

export interface SupportedLanguage {
  code: string;       // Speech recognition / TTS BCP-47 tag (e.g. 'ta-IN', 'en-IN')
  translateCode: string; // ISO-639 code for translation API (e.g. 'ta', 'en', 'hi')
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: 'en-IN', translateCode: 'en', name: 'English', nativeName: 'English' },
  { code: 'ta-IN', translateCode: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'hi-IN', translateCode: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'te-IN', translateCode: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'kn-IN', translateCode: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml-IN', translateCode: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'mr-IN', translateCode: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'bn-IN', translateCode: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'gu-IN', translateCode: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'pa-IN', translateCode: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'es-ES', translateCode: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'fr-FR', translateCode: 'fr', name: 'French', nativeName: 'Français' },
];

export interface TranslationOutput {
  originalText: string;
  originalRomanized: string | null;
  translatedText: string;
  translatedRomanized: string | null;
  englishMeaning: string; // Always kept for driving the 3D ISL Sign Simulator
  detectedSourceCode: string;
  detectedSourceName: string;
  targetCode: string;
  targetName: string;
  targetSpeechCode: string;
}

// Fast deterministic Unicode script detector
export function detectScriptFromText(text: string): { iso: string; name: string; bcp47: string } | null {
  if (!text) return null;
  if (/[\u0B80-\u0BFF]/.test(text)) return { iso: 'ta', name: 'Tamil', bcp47: 'ta-IN' };
  if (/[\u0900-\u097F]/.test(text)) return { iso: 'hi', name: 'Hindi', bcp47: 'hi-IN' };
  if (/[\u0C00-\u0C7F]/.test(text)) return { iso: 'te', name: 'Telugu', bcp47: 'te-IN' };
  if (/[\u0C80-\u0CFF]/.test(text)) return { iso: 'kn', name: 'Kannada', bcp47: 'kn-IN' };
  if (/[\u0D00-\u0D7F]/.test(text)) return { iso: 'ml', name: 'Malayalam', bcp47: 'ml-IN' };
  if (/[\u0980-\u09FF]/.test(text)) return { iso: 'bn', name: 'Bengali', bcp47: 'bn-IN' };
  if (/[\u0A80-\u0AFF]/.test(text)) return { iso: 'gu', name: 'Gujarati', bcp47: 'gu-IN' };
  if (/[\u0A00-\u0A7F]/.test(text)) return { iso: 'pa', name: 'Punjabi', bcp47: 'pa-IN' };
  return null;
}

// Lightweight deterministic fallback Romanizer for Tamil & Devanagari if API romanization is absent
const TAMIL_CHAR_MAP: Record<string, string> = {
  'அ': 'a', 'ஆ': 'aa', 'இ': 'i', 'ஈ': 'ee', 'உ': 'u', 'ஊ': 'oo', 'எ': 'e', 'ஏ': 'ae', 'ஐ': 'ai', 'ஒ': 'o', 'ஓ': 'oa', 'ஔ': 'au',
  'க': 'ka', 'ங': 'nga', 'ச': 'cha', 'ஞ': 'nya', 'ட': 'ta', 'ண': 'na', 'த': 'tha', 'ந': 'na', 'ப': 'pa', 'ம': 'ma',
  'ய': 'ya', 'ர': 'ra', 'ல': 'la', 'வ': 'va', 'ழ': 'zha', 'ள': 'la', 'ற': 'ra', 'ன': 'na', 'ஜ': 'ja', 'ஷ': 'sha', 'ஸ': 'sa', 'ஹ': 'ha',
  'ா': 'aa', 'ி': 'i', 'ீ': 'ee', 'ு': 'u', 'ூ': 'oo', 'ெ': 'e', 'ே': 'ae', 'ை': 'ai', 'ொ': 'o', 'ோ': 'oa', 'ௌ': 'au', '்': '', 'ஃ': 'h'
};

const DEVANAGARI_CHAR_MAP: Record<string, string> = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au',
  'क': 'ka', 'ख': 'kha', 'ग': 'ga', 'घ': 'gha', 'च': 'cha', 'छ': 'chha', 'ज': 'ja', 'झ': 'jha',
  'ट': 'ta', 'ठ': 'tha', 'ड': 'da', 'ढ': 'dha', 'ण': 'na', 'त': 'ta', 'थ': 'tha', 'द': 'da', 'ध': 'dha', 'न': 'na',
  'प': 'pa', 'फ': 'pha', 'ब': 'ba', 'भ': 'bha', 'म': 'ma', 'य': 'ya', 'र': 'ra', 'ल': 'la', 'व': 'va',
  'श': 'sha', 'ष': 'sha', 'स': 'sa', 'ह': 'ha',
  'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', '्': '', 'ं': 'n', 'ँ': 'n'
};

export function fallbackTransliterate(text: string): string | null {
  if (!/[^\u0000-\u024F\s.,!?'"0-9-]/.test(text)) return null;
  let out = '';
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];
    if (TAMIL_CHAR_MAP[ch] !== undefined) {
      let base = TAMIL_CHAR_MAP[ch];
      // Strip inherent 'a' if followed by a vowel sign or virama
      if (base.endsWith('a') && next && ['ா', 'ி', 'ீ', 'ு', 'ூ', 'ெ', 'ே', 'ை', 'ொ', 'ோ', 'ௌ', '்'].includes(next)) {
        base = base.slice(0, -1);
      }
      out += base;
    } else if (DEVANAGARI_CHAR_MAP[ch] !== undefined) {
      let base = DEVANAGARI_CHAR_MAP[ch];
      if (base.endsWith('a') && next && ['ा', 'ि', 'ी', 'ु', 'ू', 'े', 'ै', 'ो', 'ौ', '्'].includes(next)) {
        base = base.slice(0, -1);
      }
      out += base;
    } else {
      out += ch;
    }
  }
  return out.trim() || null;
}

class TranslationService {
  private cache = new Map<string, { translated: string; srcRoman: string | null; tgtRoman: string | null }>();

  private async queryGoogleTranslate(
    text: string,
    sl: string,
    tl: string
  ): Promise<{ translated: string; srcRoman: string | null; tgtRoman: string | null } | null> {
    const cacheKey = `${sl}|${tl}|${text}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&dt=t&dt=rm&q=${encodeURIComponent(text)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);

      if (!res.ok) return null;
      const data = await res.json();
      if (!Array.isArray(data) || !Array.isArray(data[0])) return null;

      let translated = '';
      let tgtRoman: string | null = null;
      let srcRoman: string | null = null;

      for (const seg of data[0]) {
        if (Array.isArray(seg)) {
          if (typeof seg[0] === 'string') translated += seg[0];
          // Google returns [translated, original, tgtTranslit, srcTranslit] on the trailing metadata row
          if (seg[0] === null && seg[1] === null) {
            if (typeof seg[2] === 'string' && seg[2].trim()) tgtRoman = seg[2].trim();
            if (typeof seg[3] === 'string' && seg[3].trim()) srcRoman = seg[3].trim();
          }
        }
      }

      if (!translated.trim()) return null;
      const value = {
        translated: translated.trim(),
        srcRoman,
        tgtRoman,
      };
      this.cache.set(cacheKey, value);
      return value;
    } catch {
      return null;
    }
  }

  private async queryMyMemory(text: string, sl: string, tl: string): Promise<string | null> {
    if (sl === tl) return text;
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sl}|${tl}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) return null;
      const data = await res.json();
      const t = data?.responseData?.translatedText?.trim();
      if (t && !t.toUpperCase().includes('MYMEMORY WARNING') && !t.toUpperCase().includes('INVALID LANGUAGE')) {
        return t;
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Full bidirectional translation + English-alphabet Romanization + English meaning for 3D ISL Sign Simulation
   */
  public async translate(
    text: string,
    sourceLangBcp47: string = 'ta-IN',
    targetLangBcp47: string = 'en-IN'
  ): Promise<TranslationOutput> {
    const cleanText = text.trim();
    const detectedScript = detectScriptFromText(cleanText);

    const srcLangObj = SUPPORTED_LANGUAGES.find(l => l.code === sourceLangBcp47)
      || SUPPORTED_LANGUAGES.find(l => l.translateCode === sourceLangBcp47.split('-')[0])
      || SUPPORTED_LANGUAGES[0];

    const tgtLangObj = SUPPORTED_LANGUAGES.find(l => l.code === targetLangBcp47)
      || SUPPORTED_LANGUAGES.find(l => l.translateCode === targetLangBcp47.split('-')[0])
      || SUPPORTED_LANGUAGES[0];

    const sl = detectedScript ? detectedScript.iso : srcLangObj.translateCode;
    const srcName = detectedScript ? detectedScript.name : srcLangObj.name;
    const tl = tgtLangObj.translateCode;

    if (!cleanText) {
      return {
        originalText: '',
        originalRomanized: null,
        translatedText: '',
        translatedRomanized: null,
        englishMeaning: '',
        detectedSourceCode: sl,
        detectedSourceName: srcName,
        targetCode: tl,
        targetName: tgtLangObj.name,
        targetSpeechCode: tgtLangObj.code,
      };
    }

    let translatedText = cleanText;
    let srcRoman: string | null = null;
    let tgtRoman: string | null = null;

    if (sl === tl) {
      // Even if source == target, get Romanization if non-English!
      if (sl !== 'en') {
        const gRes = await this.queryGoogleTranslate(cleanText, sl, 'en');
        if (gRes) {
          srcRoman = gRes.srcRoman;
          tgtRoman = gRes.srcRoman;
        }
      }
    } else {
      const gRes = await this.queryGoogleTranslate(cleanText, 'auto', tl);
      if (gRes) {
        translatedText = gRes.translated;
        srcRoman = gRes.srcRoman;
        tgtRoman = gRes.tgtRoman;
      } else {
        const mm = await this.queryMyMemory(cleanText, sl, tl);
        if (mm) translatedText = mm;
      }
    }

    // Also compute English meaning for 3D ISL Sign animation if target isn't English
    let englishMeaning = tl === 'en' ? translatedText : (sl === 'en' ? cleanText : '');
    if (!englishMeaning) {
      const enRes = await this.queryGoogleTranslate(cleanText, sl, 'en');
      englishMeaning = enRes?.translated || (await this.queryMyMemory(cleanText, sl, 'en')) || translatedText;
    }

    // Ensure English-alphabet Romanization is always populated for non-Latin scripts
    const originalRomanized = sl !== 'en' ? (srcRoman || fallbackTransliterate(cleanText)) : null;
    const translatedRomanized = tl !== 'en' ? (tgtRoman || fallbackTransliterate(translatedText)) : null;

    return {
      originalText: cleanText,
      originalRomanized,
      translatedText,
      translatedRomanized,
      englishMeaning,
      detectedSourceCode: sl,
      detectedSourceName: srcName,
      targetCode: tl,
      targetName: tgtLangObj.name,
      targetSpeechCode: tgtLangObj.code,
    };
  }

  /** Backward-compatible helper used by other components */
  public async translateToEnglish(text: string, sourceLangCode: string = 'en-IN') {
    const res = await this.translate(text, sourceLangCode, 'en-IN');
    return {
      englishText: res.englishMeaning || res.translatedText,
      detectedLanguage: res.detectedSourceName,
      romanized: res.originalRomanized,
    };
  }
}

export const translationService = new TranslationService();

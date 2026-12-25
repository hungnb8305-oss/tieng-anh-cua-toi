/**
 * Tiện ích phát âm tiếng Anh bằng Web Speech API, ưu tiên giọng Anh-Anh (en-GB).
 */
export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * Làm sạch chuỗi trước khi đọc TTS tiếng Anh:
 * - Tách bỏ phần dịch nghĩa tiếng Việt nằm trong ngoặc đơn ở cuối câu ví dụ, vd:
 *   "I am Hung. (Tôi là Hùng.)" -> "I am Hung."
 * - Với mục từ kiểu "be (am/is/are)" -> "be: am, is, are" hoặc "a / an" -> "a, an"
 */
export function sanitizeEnglishForSpeech(raw: string): string {
  return raw
    .replace(/\s*\([^)]*[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ][^)]*\)\s*/gi, ' ')
    .replace(/\//g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speakEnglish(text: string, rate: number = 0.92): boolean {
  const cleanText = sanitizeEnglishForSpeech(text);
  if (!isSpeechSupported() || !cleanText) {
    return false;
  }

  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = 'en-GB';
  utterance.rate = rate;

  const voices = synth.getVoices();
  const gbVoice =
    voices.find((v) => v.lang.toLowerCase().replace('_', '-') === 'en-gb') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('en'));

  if (gbVoice) {
    utterance.voice = gbVoice;
  }

  synth.speak(utterance);
  return true;
}

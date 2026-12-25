function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export interface SpeakingSentenceVariant {
  label: string;
  english: string;
  pronunciationVi: string;
  meaningVi: string;
}

export interface Speaking15Sentence {
  id: string;
  sourceTag?: '15.1' | 'A2 mở rộng' | string;
  examinerQuestion: string;
  examinerPronVi: string;
  examinerVi: string;
  english: string;
  pronunciationVi: string;
  meaningVi: string;
  variants?: SpeakingSentenceVariant[];
}

export interface Speaking15Topic {
  id: string;
  topicNumber: number;
  categoryGroup?: '15.1' | 'A2 mở rộng' | string;
  titleEn: string;
  titleVi: string;
  unitNote: string;
  tipVi?: string;
  sentences: Speaking15Sentence[];
}

export interface WordMatchItem {
  displayWord: string;
  status: 'correct' | 'close' | 'missed';
}

export interface SpeakingEvalResult {
  accuracyPercent: number;
  passed: boolean;
  transcript: string;
  words: WordMatchItem[];
  feedbackVi: string;
}

const NUMBER_TO_WORD: Record<string, string> = {
  '0': 'zero',
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
  '10': 'ten',
  '11': 'eleven',
  '12': 'twelve',
  '13': 'thirteen',
  '14': 'fourteen',
  '15': 'fifteen',
  '16': 'sixteen',
  '17': 'seventeen',
  '18': 'eighteen',
  '19': 'nineteen',
  '20': 'twenty',
  '21': 'twenty one',
  '22': 'twenty two',
  '25': 'twenty five',
  '30': 'thirty',
  '40': 'forty',
  '50': 'fifty',
  '60': 'sixty',
  '70': 'seventy',
  '80': 'eighty',
  '90': 'ninety',
  '100': 'one hundred',
  '2000': 'two thousand',
  '2001': 'two thousand one',
  '2002': 'two thousand two',
  '2003': 'two thousand three',
  '2004': 'two thousand four',
  '2005': 'two thousand five',
  '2006': 'two thousand six',
  '2007': 'two thousand seven',
  '2008': 'two thousand eight',
  '2009': 'two thousand nine',
  '2010': 'two thousand ten',
  '1st': 'first',
  '2nd': 'second',
  '3rd': 'third',
  '10th': 'tenth',
  '15th': 'fifteenth',
  '20th': 'twentieth',
};

const SYNONYM_CANONICAL: Record<string, string> = {
  favourite: 'favorite',
  colour: 'color',
  colours: 'colors',
  kilometres: 'kilometers',
  kilometre: 'kilometer',
  maths: 'math',
  mum: 'mom',
  aitch: 'h',
  you: 'u',
  en: 'n',
  gee: 'g',
};

const VIETNAMESE_PROPER_NOUNS = new Set([
  'hung',
  'nguyen',
  'bac',
  'ninh',
  'binh',
  'hai',
  'phong',
  'da',
  'nang',
  'hanoi',
  'quan',
  'ho',
  'pho',
  'bun',
  'cha',
  'sam',
  'son',
  'utc',
  'vietnam',
]);

/**
 * Chuẩn hóa chuỗi tiếng Anh từ câu mẫu hoặc SpeechRecognition để so khớp công bằng:
 * - Đổi số ("4", "20", "2006") sang chữ ("four", "twenty", "two thousand six")
 * - Gộp viết tắt phổ biến ("what's" -> "what is", "it's" -> "it is", "i'm" -> "i am", "a.m." -> "am")
 * - Tách từ đánh vần kiểu "H-U-N-G" -> "h u n g"
 */
export function normalizeSpokenTokens(raw: string): string[] {
  let s = raw.toLowerCase().trim();

  // Chuẩn hóa a.m. / p.m. / u.t.c.
  s = s
    .replace(/\ba\.?\s*m\.?\b/g, 'am')
    .replace(/\bp\.?\s*m\.?\b/g, 'pm')
    .replace(/\bu\.?\s*t\.?\s*c\.?\b/g, 'utc');

  // Mở rộng các dạng rút gọn thông dụng
  s = s
    .replace(/\bwhat's\b/g, 'what is')
    .replace(/\bit's\b/g, 'it is')
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\bdon't\b/g, 'do not')
    .replace(/\bcan't\b/g, 'cannot')
    .replace(/\bhard-working\b/g, 'hardworking')
    .replace(/\bhard working\b/g, 'hardworking');

  // Nếu có chuỗi đánh vần kiểu H-U-N-G (các chữ cái đơn nối bằng gạch ngang)
  s = s.replace(/\b([a-z])(?:-([a-z]))+\b/g, (match) => match.replace(/-/g, ' '));

  // Bỏ dấu câu còn lại
  s = s.replace(/[^a-z0-9\s]/g, ' ');

  const rawTokens = s.split(/\s+/).filter(Boolean);
  const out: string[] = [];

  for (const tok of rawTokens) {
    if (NUMBER_TO_WORD[tok]) {
      for (const sub of NUMBER_TO_WORD[tok].split(' ')) {
        out.push(sub);
      }
    } else {
      out.push(SYNONYM_CANONICAL[tok] ?? tok);
    }
  }

  return out;
}

/**
 * Chấm mức độ khớp từng từ giữa câu mục tiêu (targetEnglish) và câu người học đọc vào mic (spokenTranscript).
 */
export function evaluateSpokenSentence(
  targetEnglish: string,
  spokenTranscript: string
): SpeakingEvalResult {
  const displayTokens = targetEnglish.trim().split(/\s+/).filter(Boolean);
  const spokenTokens = normalizeSpokenTokens(spokenTranscript);

  // Hỗ trợ trường hợp đánh vần "H-U-N-G" mà SpeechRecognition gộp luôn thành "hung"
  const compactSpoken = spokenTokens.join('');

  if (displayTokens.length === 0) {
    return {
      accuracyPercent: 0,
      passed: false,
      transcript: spokenTranscript.trim(),
      words: [],
      feedbackVi: 'Không có câu mục tiêu để chấm.',
    };
  }

  if (spokenTokens.length === 0) {
    return {
      accuracyPercent: 0,
      passed: false,
      transcript: '',
      words: displayTokens.map((w) => ({ displayWord: w, status: 'missed' })),
      feedbackVi: 'Chưa nghe rõ giọng nói. Hãy giữ mic gần hơn và đọc to, rõ từng từ nhé!',
    };
  }

  // Dùng con trỏ dò tuần tự có cửa sổ linh hoạt để giữ đúng trật tự câu
  const usedSpoken = new Array<boolean>(spokenTokens.length).fill(false);
  let cursor = 0;
  let totalScore = 0;
  const wordResults: WordMatchItem[] = [];

  for (const displayWord of displayTokens) {
    // Trường hợp từ đánh vần kiểu "H-U-N-G."
    const cleanAlpha = displayWord.toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (/^[a-z](?:-[a-z]){2,}$/.test(cleanAlpha)) {
      const joinedWord = cleanAlpha.replace(/-/g, '');
      if (
        spokenTokens.includes(joinedWord) ||
        compactSpoken.includes(joinedWord)
      ) {
        totalScore += 1;
        wordResults.push({ displayWord, status: 'correct' });
        continue;
      }
    }

    const subTargets = normalizeSpokenTokens(displayWord);
    if (subTargets.length === 0) {
      totalScore += 1;
      wordResults.push({ displayWord, status: 'correct' });
      continue;
    }

    // Kiểm tra tất cả subTargets của từ hiển thị này (vd "2006" -> ["two","thousand","six"])
    let matchedSub = 0;
    let closeSub = 0;

    for (const targetTok of subTargets) {
      let foundIdx = -1;
      let matchKind: 'exact' | 'close' | 'none' = 'none';

      // Tìm khớp chính xác quanh vị trí con trỏ trước, sau đó mở rộng toàn câu
      const windowEnd = Math.min(spokenTokens.length, cursor + 6);
      for (let i = Math.max(0, cursor - 2); i < windowEnd; i++) {
        if (!usedSpoken[i] && spokenTokens[i] === targetTok) {
          foundIdx = i;
          matchKind = 'exact';
          break;
        }
      }

      if (foundIdx === -1) {
        for (let i = 0; i < spokenTokens.length; i++) {
          if (!usedSpoken[i] && spokenTokens[i] === targetTok) {
            foundIdx = i;
            matchKind = 'exact';
            break;
          }
        }
      }

      // Nếu chưa khớp tuyệt đối, kiểm tra phát âm gần đúng (Levenshtein <= 1 cho từ >= 4 ký tự, hoặc tên riêng tiếng Việt)
      if (foundIdx === -1) {
        const isVnProper = VIETNAMESE_PROPER_NOUNS.has(targetTok);
        const maxDist = isVnProper ? 2 : targetTok.length >= 6 ? 2 : targetTok.length >= 4 ? 1 : 0;
        if (maxDist > 0) {
          for (let i = Math.max(0, cursor - 2); i < Math.min(spokenTokens.length, cursor + 6); i++) {
            if (
              !usedSpoken[i] &&
              levenshteinDistance(spokenTokens[i], targetTok) <= maxDist
            ) {
              foundIdx = i;
              matchKind = isVnProper ? 'exact' : 'close';
              break;
            }
          }
        }
      }

      if (foundIdx !== -1) {
        usedSpoken[foundIdx] = true;
        cursor = Math.max(cursor, foundIdx + 1);
        if (matchKind === 'exact') {
          matchedSub++;
        } else {
          closeSub++;
        }
      }
    }

    const ratio = (matchedSub + closeSub * 0.75) / subTargets.length;
    if (matchedSub === subTargets.length || ratio >= 0.9) {
      totalScore += 1;
      wordResults.push({ displayWord, status: 'correct' });
    } else if (ratio >= 0.5) {
      totalScore += 0.75;
      wordResults.push({ displayWord, status: 'close' });
    } else {
      wordResults.push({ displayWord, status: 'missed' });
    }
  }

  const accuracyPercent = Math.min(
    100,
    Math.round((totalScore / displayTokens.length) * 100)
  );
  const passed = accuracyPercent >= 75;

  let feedbackVi = '';
  if (accuracyPercent >= 92) {
    feedbackVi = 'Tuyệt vời! Bạn phát âm rất rõ và khớp gần như trọn vẹn cả câu.';
  } else if (accuracyPercent >= 75) {
    feedbackVi =
      'Đạt yêu cầu! Bạn đã nói trôi chảy ý chính — chạm vào các từ màu vàng/đỏ để nghe lại từ đó.';
  } else if (accuracyPercent >= 45) {
    feedbackVi =
      'Khá tốt! Hãy bấm "Nghe chậm 0.75x" rồi đọc lại chậm rãi các từ tô đỏ nhé.';
  } else {
    feedbackVi =
      'Cố lên! Hãy mở "Hiện cách đọc & dịch", nghe mẫu chậm 0.75x và thử nói lại lần nữa.';
  }

  return {
    accuracyPercent,
    passed,
    transcript: spokenTranscript.trim(),
    words: wordResults,
    feedbackVi,
  };
}

import { SM2Quality } from './sm2';

export interface SpellingGradeResult {
  normalizedInput: string;
  normalizedTarget: string;
  isCorrect: boolean;
  isMinorTypo: boolean;
  distance: number;
  sm2Quality: SM2Quality;
  feedbackVi: string;
  warningMessage?: string;
}

export interface OpenClozeGradeResult {
  normalizedInput: string;
  acceptedAnswers: string[];
  isCorrect: boolean;
  feedbackVi: string;
  warningMessage?: string;
}

export interface FormFillGradeResult {
  normalizedInput: string;
  primaryAnswer: string;
  isCorrect: boolean;
  feedbackVi: string;
}

/**
 * Chuẩn hóa chuỗi cơ bản: bỏ khoảng trắng thừa hai đầu, gộp khoảng trắng giữa, chuyển chữ thường.
 */
export function normalizeAnswer(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Chuẩn hóa dạng nén cho Gõ từ Part 6: bỏ khoảng trắng & dấu gạch ngang, đồng nhất dấu (é -> e).
 */
export function normalizeCompactWord(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '');
}

/**
 * Chuẩn hóa linh hoạt cho bài Điền biểu mẫu (Part 7 Form Fill, câu 51–55):
 * - Bỏ dấu trọng âm (café -> cafe), dấu chấm than, dấu chấm cuối
 * - Đồng nhất ký hiệu giờ (3:30 == 3.30, p.m. == pm, a.m. == am)
 * - Đồng nhất dấu gạch nối (3–9 == 3-9), bỏ ký hiệu tiền tệ £ hoặc đơn vị in sẵn trên form
 */
export function normalizeFormFillText(
  value: string,
  prefixUnit?: string,
  suffixUnit?: string
): string {
  let s = value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[–—]/g, '-')
    .replace(/p\.m\.?/g, 'pm')
    .replace(/a\.m\.?/g, 'am')
    .replace(/(\d):(\d)/g, '$1.$2')
    .replace(/[!?,]+$/g, '')
    .replace(/\.+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (prefixUnit) {
    const normPre = prefixUnit.trim().toLowerCase();
    if (s.startsWith(normPre)) {
      s = s.slice(normPre.length).trim();
    }
  }
  s = s.replace(/^£\s*/, '');

  if (suffixUnit) {
    const normSuf = suffixUnit
      .trim()
      .toLowerCase()
      .replace(/^,\s*/, '')
      .replace(/p\.m\.?/g, 'pm')
      .replace(/a\.m\.?/g, 'am')
      .replace(/\.+$/g, '')
      .trim();
    if (normSuf && s.endsWith(normSuf)) {
      s = s.slice(0, s.length - normSuf.length).replace(/,\s*$/, '').trim();
    }
  }

  return s;
}

/**
 * Tính khoảng cách Damerau-Levenshtein (Optimal String Alignment).
 */
export function damerauLevenshteinDistance(a: string, b: string): number {
  const lenA = a.length;
  const lenB = b.length;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  const dp: number[][] = Array.from({ length: lenA + 1 }, () =>
    Array<number>(lenB + 1).fill(0)
  );

  for (let i = 0; i <= lenA; i++) dp[i][0] = i;
  for (let j = 0; j <= lenB; j++) dp[0][j] = j;

  for (let i = 1; i <= lenA; i++) {
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );

      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }

  return dp[lenA][lenB];
}

/**
 * Chấm điểm chế độ Gõ từ (Part 6 - Definition Spelling).
 */
export function gradeSpellingAnswer(
  userInput: string,
  targetAnswer: string,
  hintPrefix?: string,
  usedExtraHint: boolean = false
): SpellingGradeResult {
  const normalizedInput = normalizeCompactWord(userInput);
  const normalizedTarget = normalizeCompactWord(targetAnswer);

  if (!normalizedInput) {
    return {
      normalizedInput,
      normalizedTarget,
      isCorrect: false,
      isMinorTypo: false,
      distance: normalizedTarget.length,
      sm2Quality: 0,
      feedbackVi: 'Bạn chưa nhập câu trả lời.',
    };
  }

  if (normalizedInput === normalizedTarget) {
    return {
      normalizedInput,
      normalizedTarget,
      isCorrect: true,
      isMinorTypo: false,
      distance: 0,
      sm2Quality: usedExtraHint ? 4 : 5,
      feedbackVi: 'Chính xác tuyệt đối!',
    };
  }

  const distance = damerauLevenshteinDistance(normalizedInput, normalizedTarget);
  const normalizedHint = hintPrefix ? normalizeCompactWord(hintPrefix) : '';
  const startsWithHint = normalizedHint
    ? normalizedInput.startsWith(normalizedHint)
    : normalizedInput[0] === normalizedTarget[0];

  if (normalizedTarget.length >= 5 && distance === 1 && startsWithHint) {
    return {
      normalizedInput,
      normalizedTarget,
      isCorrect: true,
      isMinorTypo: true,
      distance,
      sm2Quality: 3,
      feedbackVi: 'Chấp nhận đáp án (có lỗi chính tả nhỏ).',
      warningMessage: `Bạn gõ "${userInput.trim()}" — chính tả chuẩn phải là "${targetAnswer}". Lưu ý khi đi thi viết cần đúng từng chữ cái!`,
    };
  }

  return {
    normalizedInput,
    normalizedTarget,
    isCorrect: false,
    isMinorTypo: false,
    distance,
    sm2Quality: 1,
    feedbackVi: `Chưa đúng. Đáp án đúng là "${targetAnswer}".`,
  };
}

/**
 * Chấm điểm câu chọn đáp án theo mã chữ cái A..H (Trắc nghiệm P2, P3a, P4, P5 & Matching P1, P3b).
 */
export function gradeMcqAnswer(
  selectedOptionId: string,
  correctOptionId: string
): boolean {
  return normalizeAnswer(selectedOptionId) === normalizeAnswer(correctOptionId);
}

/**
 * Chấm điểm bài điền 1 từ vào thư/email (Part 7 - Open Cloze).
 */
export function gradeOpenClozeAnswer(
  userInput: string,
  answer: string | string[]
): OpenClozeGradeResult {
  const acceptedList = (Array.isArray(answer) ? answer : [answer]).map((a) =>
    normalizeAnswer(a)
  );
  const displayAccepted = Array.isArray(answer) ? answer.join(' / ') : answer;
  const normalizedInput = normalizeAnswer(userInput);

  if (!normalizedInput) {
    return {
      normalizedInput,
      acceptedAnswers: acceptedList,
      isCorrect: false,
      feedbackVi: 'Bạn chưa nhập từ cần điền.',
    };
  }

  if (normalizedInput.includes(' ')) {
    return {
      normalizedInput,
      acceptedAnswers: acceptedList,
      isCorrect: false,
      feedbackVi: `Chưa đúng. Đáp án là "${displayAccepted}".`,
      warningMessage: 'Lưu ý quy tắc Part 7: Mỗi chỗ trống chỉ được điền ĐÚNG 1 TỪ.',
    };
  }

  const isExact = acceptedList.includes(normalizedInput);
  if (isExact) {
    return {
      normalizedInput,
      acceptedAnswers: acceptedList,
      isCorrect: true,
      feedbackVi:
        acceptedList.length > 1
          ? `Chính xác! (Các đáp án chấp nhận: ${displayAccepted})`
          : 'Chính xác!',
    };
  }

  return {
    normalizedInput,
    acceptedAnswers: acceptedList,
    isCorrect: false,
    feedbackVi: `Chưa đúng. Đáp án đúng: "${displayAccepted}".`,
  };
}

/**
 * Chấm điểm bài Điền thông tin vào biểu mẫu (Part 7 Form Fill, câu 51–55).
 */
export function gradeFormFillAnswer(
  userInput: string,
  acceptedAnswers: string[],
  prefixUnit?: string,
  suffixUnit?: string
): FormFillGradeResult {
  const primaryAnswer = acceptedAnswers[0] ?? '';
  const normalizedInput = normalizeFormFillText(userInput, prefixUnit, suffixUnit);

  if (!normalizedInput) {
    return {
      normalizedInput,
      primaryAnswer,
      isCorrect: false,
      feedbackVi: 'Bạn chưa điền thông tin.',
    };
  }

  const normalizedAccepted = acceptedAnswers.map((ans) =>
    normalizeFormFillText(ans, prefixUnit, suffixUnit)
  );

  const isMatch = normalizedAccepted.includes(normalizedInput);
  return {
    normalizedInput,
    primaryAnswer,
    isCorrect: isMatch,
    feedbackVi: isMatch
      ? 'Chính xác!'
      : `Chưa đúng. Thông tin cần điền: "${primaryAnswer}".`,
  };
}

import { WritingQuestion, WritingRubricResult } from '../types';

/**
 * Đếm số từ tiếng Anh trong bài viết (tách theo khoảng trắng, bỏ khoảng trắng thừa).
 */
export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export type WordLengthStatus = 'empty' | 'too_short' | 'near_range' | 'optimal' | 'too_long';

export function evaluateWordLength(
  wordCount: number,
  minWords: number = 25,
  maxWords: number = 35
): { status: WordLengthStatus; labelVi: string; score5: number } {
  if (wordCount === 0) {
    return { status: 'empty', labelVi: `Mục tiêu: ${minWords}–${maxWords} từ`, score5: 0 };
  }
  if (wordCount >= minWords && wordCount <= maxWords) {
    return {
      status: 'optimal',
      labelVi: `Độ dài chuẩn (${wordCount}/${minWords}–${maxWords} từ)`,
      score5: 5,
    };
  }
  if (
    (wordCount >= minWords - 5 && wordCount < minWords) ||
    (wordCount > maxWords && wordCount <= maxWords + 7)
  ) {
    const diff =
      wordCount < minWords
        ? `thiếu ${minWords - wordCount} từ`
        : `dư ${wordCount - maxWords} từ`;
    return {
      status: 'near_range',
      labelVi: `Gần chuẩn (${diff} so với mốc ${minWords}–${maxWords} từ)`,
      score5: 4,
    };
  }
  if (wordCount < minWords - 5) {
    return {
      status: 'too_short',
      labelVi: `Còn quá ngắn (cần thêm ít nhất ${minWords - wordCount} từ)`,
      score5: wordCount >= 12 ? 2 : 1,
    };
  }
  return {
    status: 'too_long',
    labelVi: `Quá dài (dư ${wordCount - maxWords} từ — nên rút gọn về ${minWords}–${maxWords} từ)`,
    score5: wordCount <= 50 ? 3 : 2,
  };
}

/**
 * Chấm sơ bộ cục bộ khi người học đang offline hoặc chưa cấu hình `ANTHROPIC_API_KEY` ở server proxy.
 */
export function buildLocalFallbackEvaluation(
  studentText: string,
  question: WritingQuestion
): WritingRubricResult {
  const trimmed = studentText.trim();
  const wordCount = countWords(trimmed);
  const lengthCheck = evaluateWordLength(wordCount, question.minWords, question.maxWords);

  const sentences = trimmed
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const hasGreeting = /^(dear|hi|hello)\b/i.test(trimmed);
  const startsUppercase = /^[A-Z]/.test(trimmed);
  const endsPunctuation = /[.!?]$/.test(trimmed);

  // Ước lượng số ý triển khai dựa trên số mệnh đề/câu độc lập
  const contentScore = Math.min(
    5,
    Math.max(1, sentences.length >= 3 ? (wordCount >= 20 ? 4 : 3) : sentences.length + 1)
  );

  let languageScore = 3;
  if (startsUppercase && endsPunctuation) languageScore += 1;
  if (!hasGreeting && question.recipientName) languageScore = Math.max(2, languageScore - 1);

  return {
    source: 'local_fallback',
    wordCount,
    contentScore,
    languageScore,
    lengthScore: lengthCheck.score5,
    totalScore: contentScore + languageScore + lengthCheck.score5,
    contentFeedbackVi:
      sentences.length >= 3
        ? 'Bài viết có đủ số câu để triển khai 3 ý; hãy tự đối chiếu từng gạch đầu dòng yêu cầu với bài mẫu bên dưới.'
        : 'Bài viết còn ít câu, có nguy cơ bỏ sót 1 trong 3 ý yêu cầu của đề bài.',
    languageFeedbackVi: hasGreeting
      ? 'Có lời chào đầu thư phù hợp và dấu câu rõ ràng. Để được sửa chi tiết từng lỗi ngữ pháp bằng AI, hãy cấu hình ANTHROPIC_API_KEY ở proxy.'
      : `Gợi ý: Nên mở đầu bằng lời chào thân mật như "Hi ${question.recipientName ?? 'friend'}," hoặc "Dear ${question.recipientName ?? 'friend'},".`,
    lengthFeedbackVi: `${lengthCheck.labelVi} (Bài làm của bạn gồm ${wordCount} từ).`,
    overallCommentVi:
      'Đây là kết quả chấm sơ bộ ngoại tuyến. Bạn hãy tham khảo bản mẫu chuẩn A2 dưới đây hoặc bật ANTHROPIC_API_KEY trong file .env để Claude AI chấm chi tiết.',
    correctedText: question.sampleAnswer,
  };
}

/**
 * Gửi bài viết lên endpoint proxy `/api/grade-writing` (KHÔNG chứa API key ở frontend).
 * Nếu proxy chưa bật key hoặc mất mạng, tự động chuyển sang bộ chấm sơ bộ ngoại tuyến.
 */
export async function submitWritingForGrading(
  studentText: string,
  question: WritingQuestion
): Promise<{ evaluation: WritingRubricResult; fallbackReasonVi?: string }> {
  try {
    const response = await fetch('/api/grade-writing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentText,
        promptSummary: question.prompt,
        stimulusText: question.stimulusText ?? '',
        requiredPoints: question.requiredPoints,
      }),
    });

    if (response.ok) {
      const data = (await response.json()) as WritingRubricResult;
      return { evaluation: data };
    }

    const errJson = (await response.json().catch(() => ({}))) as {
      error?: string;
      message?: string;
    };

    const reason =
      errJson.error === 'MISSING_API_KEY'
        ? 'Proxy chưa được cấu hình biến môi trường ANTHROPIC_API_KEY trong file .env — đang hiển thị chế độ chấm sơ bộ & bài mẫu tham khảo.'
        : errJson.message ||
          'Không kết nối được tới Claude API qua proxy — đang hiển thị chế độ chấm sơ bộ ngoại tuyến.';

    return {
      evaluation: buildLocalFallbackEvaluation(studentText, question),
      fallbackReasonVi: reason,
    };
  } catch {
    return {
      evaluation: buildLocalFallbackEvaluation(studentText, question),
      fallbackReasonVi:
        'Thiết bị đang ngoại tuyến hoặc chưa chạy proxy `/api/grade-writing` — đang hiển thị chấm sơ bộ & bài mẫu chuẩn A2.',
    };
  }
}

import { WordProgress } from '../types';

export type SM2Quality = 0 | 1 | 2 | 3 | 4 | 5;

const MIN_EASE_FACTOR = 1.3;
const DEFAULT_EASE_FACTOR = 2.5;
/** Khi trả lời sai, cho từ quay lại ôn sau 10 phút */
const RETRY_DELAY_MINUTES = 10;

/**
 * Khởi tạo trạng thái SM-2 mặc định cho một từ mới chưa từng học.
 */
export function createInitialWordProgress(wordId: string, now: Date = new Date()): WordProgress {
  return {
    wordId,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: DEFAULT_EASE_FACTOR,
    nextReviewAt: now.toISOString(),
    lastReviewedAt: now.toISOString(),
    rightCount: 0,
    wrongCount: 0,
    isBookmarked: false,
  };
}

/**
 * Thuật toán lặp lại ngắt quãng SM-2 (SuperMemo-2).
 *
 * Thang điểm chất lượng (quality):
 * - 5: Nhớ chính xác, phản xạ nhanh
 * - 4: Nhớ chính xác sau vài giây suy nghĩ
 * - 3: Nhớ đúng nhưng còn vất vả / gõ lệch 1 ký tự nhỏ (có cảnh báo)
 * - 2, 1, 0: Trả lời sai hoặc không nhớ -> reset chu kỳ để ôn lại sớm
 */
export function calculateNextSM2(
  current: WordProgress | undefined,
  quality: SM2Quality,
  now: Date = new Date()
): WordProgress {
  const base = current ?? createInitialWordProgress('', now);

  let { repetitions, intervalDays, easeFactor, rightCount, wrongCount } = base;

  // Công thức cập nhật hệ số dễ (Ease Factor) chuẩn của SM-2:
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  easeFactor = Math.max(MIN_EASE_FACTOR, Number((easeFactor + delta).toFixed(2)));

  let nextReviewDate: Date;

  if (quality < 3) {
    // Từ sai: reset chuỗi nhớ liên tiếp, quay lại ôn sớm sau 10 phút
    repetitions = 0;
    intervalDays = 0;
    wrongCount += 1;
    nextReviewDate = new Date(now.getTime() + RETRY_DELAY_MINUTES * 60 * 1000);
  } else {
    // Từ đúng: giãn khoảng cách ôn tập theo cấp số nhân với Ease Factor
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = quality === 3 ? 3 : 6;
    } else {
      const multiplier = quality === 3 ? Math.max(1.2, easeFactor * 0.8) : easeFactor;
      intervalDays = Math.max(1, Math.round(intervalDays * multiplier));
    }
    repetitions += 1;
    rightCount += 1;
    nextReviewDate = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);
  }

  return {
    ...base,
    repetitions,
    intervalDays,
    easeFactor,
    rightCount,
    wrongCount,
    lastReviewedAt: now.toISOString(),
    nextReviewAt: nextReviewDate.toISOString(),
  };
}

/**
 * Kiểm tra từ đã đến hạn cần ôn tập tại thời điểm `now` hay chưa.
 * Từ chưa học bao giờ (undefined) được tính là cần học/ôn.
 */
export function isDueForReview(progress: WordProgress | undefined, now: Date = new Date()): boolean {
  if (!progress) return true;
  return new Date(progress.nextReviewAt).getTime() <= now.getTime();
}

/**
 * Kiểm tra từ đã được coi là "Đã thuộc" hay chưa:
 * Đã nhớ đúng liên tiếp ít nhất 2 lần và chu kỳ ôn >= 3 ngày.
 */
export function isWordMastered(progress: WordProgress | undefined): boolean {
  if (!progress) return false;
  return progress.repetitions >= 2 && progress.intervalDays >= 3;
}

/**
 * Xác định từ có nằm trong "Sổ từ khó" hay không:
 * - Người dùng chủ động đánh dấu sao (isBookmarked)
 * - Hoặc sai từ 2 lần trở lên
 * - Hoặc đã từng sai và hệ số dễ tụt xuống dưới 2.2
 */
export function isHardWord(progress: WordProgress | undefined): boolean {
  if (!progress) return false;
  return (
    progress.isBookmarked ||
    progress.wrongCount >= 2 ||
    (progress.wrongCount >= 1 && progress.easeFactor < 2.2)
  );
}

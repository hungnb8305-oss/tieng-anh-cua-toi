import { describe, expect, it } from 'vitest';
import {
  calculateNextSM2,
  createInitialWordProgress,
  isDueForReview,
  isHardWord,
  isWordMastered,
} from '../src/lib/sm2';
import { recordStudyActivity } from '../src/lib/stats';
import { DEFAULT_USER_STATS } from '../src/services/storage';

describe('Thuật toán lặp lại ngắt quãng SM-2', () => {
  const fixedNow = new Date('2026-12-19T08:00:00.000Z');

  it('tăng dần khoảng cách ngày ôn (1 -> 6 -> ~15 ngày) khi nhớ tốt liên tiếp', () => {
    const initial = createInitialWordProgress('p6-001', fixedNow);

    // Lần 1 nhớ rõ (q = 5) -> 1 ngày
    const step1 = calculateNextSM2(initial, 5, fixedNow);
    expect(step1.repetitions).toBe(1);
    expect(step1.intervalDays).toBe(1);
    expect(step1.easeFactor).toBe(2.6);
    expect(step1.rightCount).toBe(1);

    // Lần 2 nhớ rõ (q = 5) -> 6 ngày
    const day2 = new Date('2026-12-20T08:00:00.000Z');
    const step2 = calculateNextSM2(step1, 5, day2);
    expect(step2.repetitions).toBe(2);
    expect(step2.intervalDays).toBe(6);
    expect(isWordMastered(step2)).toBe(true);

    // Lần 3 nhớ rõ (q = 5) -> round(6 * 2.8) = 17 ngày
    const day8 = new Date('2026-12-26T08:00:00.000Z');
    const step3 = calculateNextSM2(step2, 5, day8);
    expect(step3.repetitions).toBe(3);
    expect(step3.intervalDays).toBeGreaterThanOrEqual(15);
  });

  it('reset chuỗi nhớ và hẹn ôn lại sau 10 phút khi trả lời sai (q < 3)', () => {
    let state = createInitialWordProgress('p6-002', fixedNow);
    state = calculateNextSM2(state, 5, fixedNow);
    state = calculateNextSM2(state, 5, new Date('2026-12-20T08:00:00.000Z'));

    const failTime = new Date('2026-12-26T08:00:00.000Z');
    const afterWrong = calculateNextSM2(state, 1, failTime);

    expect(afterWrong.repetitions).toBe(0);
    expect(afterWrong.intervalDays).toBe(0);
    expect(afterWrong.wrongCount).toBe(1);

    // Trước 10 phút chưa đến hạn, sau 10 phút đã đến hạn ôn lại
    expect(isDueForReview(afterWrong, new Date('2026-12-26T08:05:00.000Z'))).toBe(false);
    expect(isDueForReview(afterWrong, new Date('2026-12-26T08:11:00.000Z'))).toBe(true);
  });

  it('không bao giờ hạ Ease Factor xuống dưới ngưỡng 1.3 và tự đưa từ hay sai vào Sổ từ khó', () => {
    let state = createInitialWordProgress('p6-024', fixedNow);
    for (let i = 0; i < 8; i++) {
      state = calculateNextSM2(state, 0, fixedNow);
    }
    expect(state.easeFactor).toBeGreaterThanOrEqual(1.3);
    expect(state.wrongCount).toBe(8);
    expect(isHardWord(state)).toBe(true);
  });

  it('tính đúng chuỗi ngày học liên tiếp (streak)', () => {
    let stats = structuredClone(DEFAULT_USER_STATS);
    stats = recordStudyActivity(stats, true, new Date('2026-12-17T10:00:00'));
    expect(stats.streakDays).toBe(1);

    // Học thêm cùng ngày không tăng streak lên 2
    stats = recordStudyActivity(stats, true, new Date('2026-12-17T19:00:00'));
    expect(stats.streakDays).toBe(1);

    // Học ngày kế tiếp -> streak = 2
    stats = recordStudyActivity(stats, true, new Date('2026-12-18T09:00:00'));
    expect(stats.streakDays).toBe(2);

    // Nghỉ cách 2 ngày -> reset streak về 1 nhưng giữ kỷ lục longestStreak = 2
    stats = recordStudyActivity(stats, true, new Date('2026-12-21T09:00:00'));
    expect(stats.streakDays).toBe(1);
    expect(stats.longestStreak).toBe(2);
  });
});

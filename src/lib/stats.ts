import { DailyStudyRecord, UserStats } from '../types';

/**
 * Chuyển đối tượng Date thành chuỗi YYYY-MM-DD theo múi giờ địa phương.
 */
export function formatLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Tính khoảng cách ngày nguyên giữa 2 chuỗi YYYY-MM-DD.
 */
export function diffDaysBetweenKeys(fromKey: string, toKey: string): number {
  const [y1, m1, d1] = fromKey.split('-').map(Number);
  const [y2, m2, d2] = toKey.split('-').map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / (24 * 60 * 60 * 1000));
}

/**
 * Ghi nhận 1 lượt học từ vựng vào thống kê ngày và tự động tính lại chuỗi ngày học (streak).
 */
export function recordStudyActivity(
  stats: UserStats,
  isCorrect: boolean,
  now: Date = new Date()
): UserStats {
  const todayKey = formatLocalDateKey(now);
  let { streakDays, longestStreak, lastStudyDate } = stats;

  if (!lastStudyDate) {
    streakDays = 1;
  } else {
    const gap = diffDaysBetweenKeys(lastStudyDate, todayKey);
    if (gap === 1) {
      streakDays += 1;
    } else if (gap > 1) {
      streakDays = 1;
    }
    // gap <= 0 (cùng ngày): giữ nguyên streakDays
  }

  longestStreak = Math.max(longestStreak, streakDays);
  lastStudyDate = todayKey;

  const historyMap = new Map<string, DailyStudyRecord>();
  for (const item of stats.dailyHistory) {
    historyMap.set(item.date, { ...item });
  }

  const todayRecord = historyMap.get(todayKey) ?? {
    date: todayKey,
    reviewedCount: 0,
    correctCount: 0,
  };
  todayRecord.reviewedCount += 1;
  if (isCorrect) {
    todayRecord.correctCount += 1;
  }
  historyMap.set(todayKey, todayRecord);

  // Giữ tối đa 60 ngày gần nhất sắp xếp tăng dần theo ngày
  const dailyHistory = Array.from(historyMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-60);

  return {
    ...stats,
    streakDays,
    longestStreak,
    lastStudyDate,
    dailyHistory,
  };
}

/**
 * Lấy dữ liệu 7 ngày gần nhất (kể cả những ngày không học = 0) để vẽ biểu đồ cột.
 */
export function getLast7DaysActivity(
  dailyHistory: DailyStudyRecord[],
  now: Date = new Date()
): Array<DailyStudyRecord & { label: string; isToday: boolean }> {
  const map = new Map(dailyHistory.map((d) => [d.date, d]));
  const result: Array<DailyStudyRecord & { label: string; isToday: boolean }> = [];
  const weekdayLabels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const key = formatLocalDateKey(d);
    const record = map.get(key) ?? { date: key, reviewedCount: 0, correctCount: 0 };
    result.push({
      ...record,
      label: offset === 0 ? 'H.nay' : weekdayLabels[d.getDay()],
      isToday: offset === 0,
    });
  }

  return result;
}

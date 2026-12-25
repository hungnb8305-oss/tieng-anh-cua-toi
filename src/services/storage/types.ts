import {
  CustomVocabItem,
  ExerciseSetProgress,
  UserStats,
  WordProgress,
} from '../../types';

export type ThemePreference = 'light' | 'dark' | 'system';

/**
 * Lớp giao diện lưu trữ trừu tượng (Repository / Adapter pattern).
 * Tách kho `custom_vocab` và `custom_vocab_progress` hoàn toàn riêng khỏi `word_progress` của Part 6.
 */
export interface IStorageAdapter {
  getAllWordProgress(): Promise<Record<string, WordProgress>>;
  getWordProgress(wordId: string): Promise<WordProgress | undefined>;
  saveWordProgress(progress: WordProgress): Promise<void>;

  getAllCustomVocab(): Promise<CustomVocabItem[]>;
  saveCustomVocabItem(item: CustomVocabItem): Promise<void>;
  saveManyCustomVocabItems(items: CustomVocabItem[]): Promise<void>;
  deleteCustomVocabItem(id: string): Promise<void>;

  getAllCustomVocabProgress(): Promise<Record<string, WordProgress>>;
  saveCustomVocabProgress(progress: WordProgress): Promise<void>;

  getAllExerciseProgress(): Promise<Record<string, ExerciseSetProgress>>;
  saveExerciseProgress(progress: ExerciseSetProgress): Promise<void>;
  deleteExerciseProgress(setId: string): Promise<void>;

  getUserStats(): Promise<UserStats>;
  saveUserStats(stats: UserStats): Promise<void>;
  getTheme(): Promise<ThemePreference>;
  saveTheme(theme: ThemePreference): Promise<void>;
  resetAllData(): Promise<void>;
}

export const DEFAULT_USER_STATS: UserStats = {
  streakDays: 0,
  longestStreak: 0,
  lastStudyDate: null,
  dailyHistory: [],
  partScores: {},
};

import { openDB, DBSchema, IDBPDatabase } from 'idb';
import {
  CustomVocabItem,
  ExerciseSetProgress,
  UserStats,
  WordProgress,
} from '../../types';
import { DEFAULT_USER_STATS, IStorageAdapter, ThemePreference } from './types';

interface A2StudyDB extends DBSchema {
  word_progress: {
    key: string;
    value: WordProgress;
  };
  custom_vocab: {
    key: string;
    value: CustomVocabItem;
  };
  custom_vocab_progress: {
    key: string;
    value: WordProgress;
  };
  exercise_progress: {
    key: string;
    value: ExerciseSetProgress;
  };
  app_meta: {
    key: string;
    value: unknown;
  };
}

const DB_NAME = 'a2-key-vocab-db';
const DB_VERSION = 3;
const STATS_KEY = 'user_stats';
const THEME_KEY = 'theme_preference';

export class IndexedDBStorageAdapter implements IStorageAdapter {
  private dbPromise: Promise<IDBPDatabase<A2StudyDB>> | null = null;

  private getDB(): Promise<IDBPDatabase<A2StudyDB>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<A2StudyDB>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('word_progress')) {
            db.createObjectStore('word_progress', { keyPath: 'wordId' });
          }
          if (!db.objectStoreNames.contains('custom_vocab')) {
            db.createObjectStore('custom_vocab', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('custom_vocab_progress')) {
            db.createObjectStore('custom_vocab_progress', { keyPath: 'wordId' });
          }
          if (!db.objectStoreNames.contains('exercise_progress')) {
            db.createObjectStore('exercise_progress', { keyPath: 'setId' });
          }
          if (!db.objectStoreNames.contains('app_meta')) {
            db.createObjectStore('app_meta');
          }
        },
      });
    }
    return this.dbPromise;
  }

  async getAllWordProgress(): Promise<Record<string, WordProgress>> {
    const db = await this.getDB();
    const allItems = await db.getAll('word_progress');
    const record: Record<string, WordProgress> = {};
    for (const item of allItems) {
      record[item.wordId] = item;
    }
    return record;
  }

  async getWordProgress(wordId: string): Promise<WordProgress | undefined> {
    const db = await this.getDB();
    return db.get('word_progress', wordId);
  }

  async saveWordProgress(progress: WordProgress): Promise<void> {
    const db = await this.getDB();
    await db.put('word_progress', progress);
  }

  async getAllCustomVocab(): Promise<CustomVocabItem[]> {
    const db = await this.getDB();
    const items = await db.getAll('custom_vocab');
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async saveCustomVocabItem(item: CustomVocabItem): Promise<void> {
    const db = await this.getDB();
    await db.put('custom_vocab', item);
  }

  async saveManyCustomVocabItems(items: CustomVocabItem[]): Promise<void> {
    const db = await this.getDB();
    const tx = db.transaction('custom_vocab', 'readwrite');
    await Promise.all([...items.map((item) => tx.store.put(item)), tx.done]);
  }

  async deleteCustomVocabItem(id: string): Promise<void> {
    const db = await this.getDB();
    const tx = db.transaction(['custom_vocab', 'custom_vocab_progress'], 'readwrite');
    await Promise.all([
      tx.objectStore('custom_vocab').delete(id),
      tx.objectStore('custom_vocab_progress').delete(id),
      tx.done,
    ]);
  }

  async getAllCustomVocabProgress(): Promise<Record<string, WordProgress>> {
    const db = await this.getDB();
    const allItems = await db.getAll('custom_vocab_progress');
    const record: Record<string, WordProgress> = {};
    for (const item of allItems) {
      record[item.wordId] = item;
    }
    return record;
  }

  async saveCustomVocabProgress(progress: WordProgress): Promise<void> {
    const db = await this.getDB();
    await db.put('custom_vocab_progress', progress);
  }

  async getAllExerciseProgress(): Promise<Record<string, ExerciseSetProgress>> {
    const db = await this.getDB();
    const allItems = await db.getAll('exercise_progress');
    const record: Record<string, ExerciseSetProgress> = {};
    for (const item of allItems) {
      record[item.setId] = item;
    }
    return record;
  }

  async saveExerciseProgress(progress: ExerciseSetProgress): Promise<void> {
    const db = await this.getDB();
    await db.put('exercise_progress', progress);
  }

  async deleteExerciseProgress(setId: string): Promise<void> {
    const db = await this.getDB();
    await db.delete('exercise_progress', setId);
  }

  async getUserStats(): Promise<UserStats> {
    const db = await this.getDB();
    const saved = (await db.get('app_meta', STATS_KEY)) as UserStats | undefined;
    if (!saved) {
      return structuredClone(DEFAULT_USER_STATS);
    }
    return {
      ...DEFAULT_USER_STATS,
      ...saved,
      dailyHistory: saved.dailyHistory ?? [],
      partScores: saved.partScores ?? {},
    };
  }

  async saveUserStats(stats: UserStats): Promise<void> {
    const db = await this.getDB();
    await db.put('app_meta', stats, STATS_KEY);
  }

  async getTheme(): Promise<ThemePreference> {
    const db = await this.getDB();
    const saved = (await db.get('app_meta', THEME_KEY)) as ThemePreference | undefined;
    return saved ?? 'system';
  }

  async saveTheme(theme: ThemePreference): Promise<void> {
    const db = await this.getDB();
    await db.put('app_meta', theme, THEME_KEY);
  }

  async resetAllData(): Promise<void> {
    const db = await this.getDB();
    // Lưu ý: Khi đặt lại tiến độ học, ta chỉ xóa tiến độ ôn tập, GIỮ NGUYÊN danh sách từ vựng người dùng đã tự nhập trong custom_vocab!
    const tx = db.transaction(
      ['word_progress', 'custom_vocab_progress', 'exercise_progress', 'app_meta'],
      'readwrite'
    );
    await Promise.all([
      tx.objectStore('word_progress').clear(),
      tx.objectStore('custom_vocab_progress').clear(),
      tx.objectStore('exercise_progress').clear(),
      tx.objectStore('app_meta').delete(STATS_KEY),
      tx.done,
    ]);
  }
}

export class LocalStorageAdapter implements IStorageAdapter {
  private readonly PROGRESS_KEY = 'a2_vocab_word_progress';
  private readonly CUSTOM_VOCAB_KEY = 'a2_custom_vocab_items';
  private readonly CUSTOM_PROGRESS_KEY = 'a2_custom_vocab_progress';
  private readonly EXERCISE_KEY = 'a2_vocab_exercise_progress';
  private readonly STATS_KEY = 'a2_vocab_user_stats';
  private readonly THEME_KEY = 'a2_vocab_theme';

  async getAllWordProgress(): Promise<Record<string, WordProgress>> {
    try {
      const raw = localStorage.getItem(this.PROGRESS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, WordProgress>) : {};
    } catch {
      return {};
    }
  }

  async getWordProgress(wordId: string): Promise<WordProgress | undefined> {
    const all = await this.getAllWordProgress();
    return all[wordId];
  }

  async saveWordProgress(progress: WordProgress): Promise<void> {
    const all = await this.getAllWordProgress();
    all[progress.wordId] = progress;
    localStorage.setItem(this.PROGRESS_KEY, JSON.stringify(all));
  }

  async getAllCustomVocab(): Promise<CustomVocabItem[]> {
    try {
      const raw = localStorage.getItem(this.CUSTOM_VOCAB_KEY);
      const list = raw ? (JSON.parse(raw) as CustomVocabItem[]) : [];
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch {
      return [];
    }
  }

  async saveCustomVocabItem(item: CustomVocabItem): Promise<void> {
    const list = await this.getAllCustomVocab();
    const idx = list.findIndex((x) => x.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.unshift(item);
    localStorage.setItem(this.CUSTOM_VOCAB_KEY, JSON.stringify(list));
  }

  async saveManyCustomVocabItems(items: CustomVocabItem[]): Promise<void> {
    const list = await this.getAllCustomVocab();
    const map = new Map(list.map((x) => [x.id, x]));
    for (const item of items) {
      map.set(item.id, item);
    }
    localStorage.setItem(
      this.CUSTOM_VOCAB_KEY,
      JSON.stringify(Array.from(map.values()))
    );
  }

  async deleteCustomVocabItem(id: string): Promise<void> {
    const list = (await this.getAllCustomVocab()).filter((x) => x.id !== id);
    localStorage.setItem(this.CUSTOM_VOCAB_KEY, JSON.stringify(list));
    const prog = await this.getAllCustomVocabProgress();
    delete prog[id];
    localStorage.setItem(this.CUSTOM_PROGRESS_KEY, JSON.stringify(prog));
  }

  async getAllCustomVocabProgress(): Promise<Record<string, WordProgress>> {
    try {
      const raw = localStorage.getItem(this.CUSTOM_PROGRESS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, WordProgress>) : {};
    } catch {
      return {};
    }
  }

  async saveCustomVocabProgress(progress: WordProgress): Promise<void> {
    const all = await this.getAllCustomVocabProgress();
    all[progress.wordId] = progress;
    localStorage.setItem(this.CUSTOM_PROGRESS_KEY, JSON.stringify(all));
  }

  async getAllExerciseProgress(): Promise<Record<string, ExerciseSetProgress>> {
    try {
      const raw = localStorage.getItem(this.EXERCISE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, ExerciseSetProgress>) : {};
    } catch {
      return {};
    }
  }

  async saveExerciseProgress(progress: ExerciseSetProgress): Promise<void> {
    const all = await this.getAllExerciseProgress();
    all[progress.setId] = progress;
    localStorage.setItem(this.EXERCISE_KEY, JSON.stringify(all));
  }

  async deleteExerciseProgress(setId: string): Promise<void> {
    const all = await this.getAllExerciseProgress();
    delete all[setId];
    localStorage.setItem(this.EXERCISE_KEY, JSON.stringify(all));
  }

  async getUserStats(): Promise<UserStats> {
    try {
      const raw = localStorage.getItem(this.STATS_KEY);
      return raw
        ? { ...DEFAULT_USER_STATS, ...(JSON.parse(raw) as UserStats) }
        : structuredClone(DEFAULT_USER_STATS);
    } catch {
      return structuredClone(DEFAULT_USER_STATS);
    }
  }

  async saveUserStats(stats: UserStats): Promise<void> {
    localStorage.setItem(this.STATS_KEY, JSON.stringify(stats));
  }

  async getTheme(): Promise<ThemePreference> {
    const raw = localStorage.getItem(this.THEME_KEY) as ThemePreference | null;
    return raw ?? 'system';
  }

  async saveTheme(theme: ThemePreference): Promise<void> {
    localStorage.setItem(this.THEME_KEY, theme);
  }

  async resetAllData(): Promise<void> {
    localStorage.removeItem(this.PROGRESS_KEY);
    localStorage.removeItem(this.CUSTOM_PROGRESS_KEY);
    localStorage.removeItem(this.EXERCISE_KEY);
    localStorage.removeItem(this.STATS_KEY);
  }
}

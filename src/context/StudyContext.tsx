import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import rawVocabData from '../data/part6_vocab.json';
import rawChangelogData from '../data/data_changelog.json';
import rawStaticCustomVocab from '../data/custom_vocab.json';
import { getPartCatalogByKey } from '../data/exercises';
import {
  CustomVocabItem,
  DataChangelogEntry,
  DefinitionSpellingQuestion,
  ExerciseSet,
  ExerciseSetProgress,
  MockExamHistoryEntry,
  QuestionAttemptResult,
  UserStats,
  WordProgress,
} from '../types';
import {
  calculateNextSM2,
  createInitialWordProgress,
  isDueForReview,
  isHardWord,
  isWordMastered,
  SM2Quality,
} from '../lib/sm2';
import { formatLocalDateKey, recordStudyActivity } from '../lib/stats';
import { DEFAULT_USER_STATS, storageService, ThemePreference } from '../services/storage';

const DELETED_STATIC_CUSTOM_KEY = 'a2_deleted_static_custom_ids';

function loadDeletedStaticIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_STATIC_CUSTOM_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

function saveDeletedStaticIds(ids: Set<string>): void {
  try {
    localStorage.setItem(DELETED_STATIC_CUSTOM_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage quota error
  }
}

interface StudyContextValue {
  isLoading: boolean;
  // Part 6 (tách biệt)
  vocabList: DefinitionSpellingQuestion[];
  changelog: DataChangelogEntry[];
  progressMap: Record<string, WordProgress>;
  dueWords: DefinitionSpellingQuestion[];
  hardWords: DefinitionSpellingQuestion[];
  masteredCount: number;
  learnedCount: number;
  reviewWord: (wordId: string, quality: SM2Quality) => Promise<WordProgress>;
  toggleBookmark: (wordId: string) => Promise<void>;

  // Phần riêng: "Từ vựng cập nhật" (không chung với Part 6)
  customVocabList: CustomVocabItem[];
  customProgressMap: Record<string, WordProgress>;
  customDueCount: number;
  customMasteredCount: number;
  upsertCustomVocab: (item: CustomVocabItem) => Promise<void>;
  importCustomVocabBatch: (items: CustomVocabItem[]) => Promise<void>;
  removeCustomVocab: (id: string) => Promise<void>;
  reviewCustomVocab: (id: string, quality: SM2Quality) => Promise<WordProgress>;

  // Luyện đề & Thi thử & Thống kê chung
  exerciseProgressMap: Record<string, ExerciseSetProgress>;
  stats: UserStats;
  theme: ThemePreference;
  todayReviewedCount: number;
  saveExerciseAttempt: (
    set: ExerciseSet,
    partKey: string,
    attempt: QuestionAttemptResult
  ) => Promise<void>;
  resetExerciseSet: (setId: string) => Promise<void>;
  recordMockExamResult: (entry: MockExamHistoryEntry) => Promise<void>;
  setTheme: (theme: ThemePreference) => Promise<void>;
  resetAllProgress: () => Promise<void>;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const vocabList = useMemo(
    () => rawVocabData as unknown as DefinitionSpellingQuestion[],
    []
  );
  const changelog = useMemo(
    () => rawChangelogData as unknown as DataChangelogEntry[],
    []
  );
  const staticCustomSeeds = useMemo(
    () => rawStaticCustomVocab as unknown as CustomVocabItem[],
    []
  );

  const [isLoading, setIsLoading] = useState(true);
  const [progressMap, setProgressMap] = useState<Record<string, WordProgress>>({});
  const [dbCustomVocab, setDbCustomVocab] = useState<CustomVocabItem[]>([]);
  const [deletedStaticIds, setDeletedStaticIds] = useState<Set<string>>(() =>
    loadDeletedStaticIds()
  );
  const [customProgressMap, setCustomProgressMap] = useState<
    Record<string, WordProgress>
  >({});
  const [exerciseProgressMap, setExerciseProgressMap] = useState<
    Record<string, ExerciseSetProgress>
  >({});
  const [stats, setStats] = useState<UserStats>(DEFAULT_USER_STATS);
  const [theme, setThemeState] = useState<ThemePreference>('system');

  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark =
        theme === 'dark' || (theme === 'system' && mediaQuery.matches);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    mediaQuery.addEventListener('change', applyTheme);
    return () => mediaQuery.removeEventListener('change', applyTheme);
  }, [theme]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [
          savedProgress,
          savedCustomWords,
          savedCustomProg,
          savedExercises,
          savedStats,
          savedTheme,
        ] = await Promise.all([
          storageService.getAllWordProgress(),
          storageService.getAllCustomVocab(),
          storageService.getAllCustomVocabProgress(),
          storageService.getAllExerciseProgress(),
          storageService.getUserStats(),
          storageService.getTheme(),
        ]);
        if (!mounted) return;
        setProgressMap(savedProgress);
        setDbCustomVocab(savedCustomWords);
        setCustomProgressMap(savedCustomProg);
        setExerciseProgressMap(savedExercises);
        setStats(savedStats);
        setThemeState(savedTheme);
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Gộp từ trong file tĩnh `src/data/custom_vocab.json` và các từ người dùng thêm trực tiếp trên app
  const customVocabList = useMemo(() => {
    const byId = new Map<string, CustomVocabItem>();
    for (const seed of staticCustomSeeds) {
      if (!deletedStaticIds.has(seed.id)) {
        byId.set(seed.id, seed);
      }
    }
    for (const item of dbCustomVocab) {
      if (
        /^cv-schedule-\d+$/.test(item.id) &&
        /^ngày\s+[1-5]\s*•/i.test(item.category)
      ) {
        byId.set(item.id, { ...item, category: '200 từ đầu' });
      } else {
        byId.set(item.id, item);
      }
    }
    return Array.from(byId.values()).sort((a, b) => {
      // Từ tự thêm thủ công mới nhất lên đầu; các từ có số thứ tự lịch học (1..200) xếp tăng dần 1 -> 200
      if (a.orderIndex !== undefined && b.orderIndex !== undefined) {
        return a.orderIndex - b.orderIndex;
      }
      if (a.orderIndex === undefined && b.orderIndex !== undefined) return -1;
      if (a.orderIndex !== undefined && b.orderIndex === undefined) return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [staticCustomSeeds, dbCustomVocab, deletedStaticIds]);

  const upsertCustomVocab = useCallback(async (item: CustomVocabItem) => {
    await storageService.saveCustomVocabItem(item);
    setDbCustomVocab((prev) => {
      const idx = prev.findIndex((x) => x.id === item.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = item;
        return copy;
      }
      return [item, ...prev];
    });
  }, []);

  const importCustomVocabBatch = useCallback(async (items: CustomVocabItem[]) => {
    if (items.length === 0) return;
    await storageService.saveManyCustomVocabItems(items);
    setDbCustomVocab((prev) => {
      const map = new Map(prev.map((x) => [x.id, x]));
      for (const item of items) {
        map.set(item.id, item);
      }
      return Array.from(map.values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
    });
  }, []);

  const removeCustomVocab = useCallback(async (id: string) => {
    await storageService.deleteCustomVocabItem(id);
    setDbCustomVocab((prev) => prev.filter((x) => x.id !== id));
    setCustomProgressMap((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setDeletedStaticIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      saveDeletedStaticIds(next);
      return next;
    });
  }, []);

  const reviewCustomVocab = useCallback(
    async (id: string, quality: SM2Quality): Promise<WordProgress> => {
      const now = new Date();
      const existing = customProgressMap[id] ?? createInitialWordProgress(id, now);
      const updated = calculateNextSM2(existing, quality, now);

      setCustomProgressMap((prev) => ({
        ...prev,
        [id]: updated,
      }));

      let nextStatsSnapshot: UserStats = DEFAULT_USER_STATS;
      setStats((prevStats) => {
        nextStatsSnapshot = recordStudyActivity(prevStats, quality >= 3, now);
        return nextStatsSnapshot;
      });

      await Promise.all([
        storageService.saveCustomVocabProgress(updated),
        storageService.saveUserStats(nextStatsSnapshot),
      ]);

      return updated;
    },
    [customProgressMap]
  );

  const reviewWord = useCallback(
    async (wordId: string, quality: SM2Quality): Promise<WordProgress> => {
      const now = new Date();
      const existing = progressMap[wordId] ?? createInitialWordProgress(wordId, now);
      const updatedProgress = calculateNextSM2(existing, quality, now);

      setProgressMap((prev) => ({
        ...prev,
        [wordId]: updatedProgress,
      }));

      let nextStatsSnapshot: UserStats = DEFAULT_USER_STATS;
      setStats((prevStats) => {
        nextStatsSnapshot = recordStudyActivity(prevStats, quality >= 3, now);
        return nextStatsSnapshot;
      });

      await Promise.all([
        storageService.saveWordProgress(updatedProgress),
        storageService.saveUserStats(nextStatsSnapshot),
      ]);

      return updatedProgress;
    },
    [progressMap]
  );

  const toggleBookmark = useCallback(
    async (wordId: string) => {
      const now = new Date();
      const existing = progressMap[wordId] ?? createInitialWordProgress(wordId, now);
      const updated: WordProgress = {
        ...existing,
        isBookmarked: !existing.isBookmarked,
      };
      setProgressMap((prev) => ({
        ...prev,
        [wordId]: updated,
      }));
      await storageService.saveWordProgress(updated);
    },
    [progressMap]
  );

  const saveExerciseAttempt = useCallback(
    async (set: ExerciseSet, partKey: string, attempt: QuestionAttemptResult) => {
      const now = new Date();
      const existing = exerciseProgressMap[set.id];
      const nextAnswers = {
        ...(existing?.answers ?? {}),
        [attempt.questionId]: attempt,
      };

      const answeredList = Object.values(nextAnswers);
      const correctCount = answeredList.filter((a) => a.isCorrect).length;
      const isCompletedNow = answeredList.length === set.questions.length;

      const updatedSetProgress: ExerciseSetProgress = {
        setId: set.id,
        part: set.part,
        totalQuestions: set.questions.length,
        correctCount,
        bestCorrectCount: Math.max(existing?.bestCorrectCount ?? 0, correctCount),
        attemptsCount: isCompletedNow
          ? (existing?.attemptsCount ?? 0) + 1
          : Math.max(1, existing?.attemptsCount ?? 1),
        lastAttemptAt: now.toISOString(),
        answers: nextAnswers,
      };

      const nextExerciseMap = {
        ...exerciseProgressMap,
        [set.id]: updatedSetProgress,
      };
      setExerciseProgressMap(nextExerciseMap);

      let nextStatsSnapshot: UserStats = DEFAULT_USER_STATS;
      setStats((prevStats) => {
        const withActivity = recordStudyActivity(prevStats, attempt.isCorrect, now);
        const catalog = getPartCatalogByKey(partKey);
        const validSetIds = new Set(catalog?.sets.map((s) => s.id) ?? [set.id]);
        const setsInSamePart = Object.values(nextExerciseMap).filter((p) =>
          validSetIds.has(p.setId)
        );
        const totalQ = setsInSamePart.reduce(
          (sum, p) => sum + Object.keys(p.answers).length,
          0
        );
        const totalCorrect = setsInSamePart.reduce((sum, p) => sum + p.correctCount, 0);
        const accuracy = totalQ > 0 ? Math.round((totalCorrect / totalQ) * 100) : 0;

        nextStatsSnapshot = {
          ...withActivity,
          partScores: {
            ...withActivity.partScores,
            [partKey]: {
              part: set.part,
              completedSets: setsInSamePart.filter(
                (p) => Object.keys(p.answers).length >= p.totalQuestions
              ).length,
              attempts: setsInSamePart.length,
              totalQuestions: totalQ,
              correctAnswers: totalCorrect,
              bestAccuracy: Math.max(
                withActivity.partScores[partKey]?.bestAccuracy ?? 0,
                accuracy
              ),
              lastAttemptAt: now.toISOString(),
            },
          },
        };
        return nextStatsSnapshot;
      });

      await Promise.all([
        storageService.saveExerciseProgress(updatedSetProgress),
        storageService.saveUserStats(nextStatsSnapshot),
      ]);
    },
    [exerciseProgressMap]
  );

  const resetExerciseSet = useCallback(
    async (setId: string) => {
      const existing = exerciseProgressMap[setId];
      if (!existing) return;

      const resetItem: ExerciseSetProgress = {
        ...existing,
        correctCount: 0,
        answers: {},
      };
      setExerciseProgressMap((prev) => ({
        ...prev,
        [setId]: resetItem,
      }));
      await storageService.saveExerciseProgress(resetItem);
    },
    [exerciseProgressMap]
  );

  const recordMockExamResult = useCallback(async (entry: MockExamHistoryEntry) => {
    const now = new Date();
    let nextStatsSnapshot: UserStats = DEFAULT_USER_STATS;
    setStats((prevStats) => {
      const withActivity = recordStudyActivity(prevStats, entry.accuracyPercent >= 50, now);
      const prevHistory = withActivity.mockExamHistory ?? [];
      nextStatsSnapshot = {
        ...withActivity,
        mockExamHistory: [entry, ...prevHistory].slice(0, 20),
      };
      return nextStatsSnapshot;
    });
    await storageService.saveUserStats(nextStatsSnapshot);
  }, []);

  const setTheme = useCallback(async (nextTheme: ThemePreference) => {
    setThemeState(nextTheme);
    await storageService.saveTheme(nextTheme);
  }, []);

  const resetAllProgress = useCallback(async () => {
    await storageService.resetAllData();
    setProgressMap({});
    setCustomProgressMap({});
    setExerciseProgressMap({});
    setStats(structuredClone(DEFAULT_USER_STATS));
  }, []);

  const dueWords = useMemo(() => {
    const now = new Date();
    return vocabList.filter((w) => isDueForReview(progressMap[w.id], now));
  }, [vocabList, progressMap]);

  const hardWords = useMemo(() => {
    return vocabList.filter((w) => isHardWord(progressMap[w.id]));
  }, [vocabList, progressMap]);

  const masteredCount = useMemo(() => {
    return vocabList.filter((w) => isWordMastered(progressMap[w.id])).length;
  }, [vocabList, progressMap]);

  const learnedCount = useMemo(() => {
    return vocabList.filter((w) => {
      const p = progressMap[w.id];
      return p && (p.rightCount > 0 || p.wrongCount > 0);
    }).length;
  }, [vocabList, progressMap]);

  const customDueCount = useMemo(() => {
    const now = new Date();
    return customVocabList.filter((w) =>
      isDueForReview(customProgressMap[w.id], now)
    ).length;
  }, [customVocabList, customProgressMap]);

  const customMasteredCount = useMemo(() => {
    return customVocabList.filter((w) =>
      isWordMastered(customProgressMap[w.id])
    ).length;
  }, [customVocabList, customProgressMap]);

  const todayReviewedCount = useMemo(() => {
    const todayKey = formatLocalDateKey(new Date());
    const today = stats.dailyHistory.find((d) => d.date === todayKey);
    return today?.reviewedCount ?? 0;
  }, [stats.dailyHistory]);

  const value: StudyContextValue = {
    isLoading,
    vocabList,
    changelog,
    progressMap,
    dueWords,
    hardWords,
    masteredCount,
    learnedCount,
    reviewWord,
    toggleBookmark,
    customVocabList,
    customProgressMap,
    customDueCount,
    customMasteredCount,
    upsertCustomVocab,
    importCustomVocabBatch,
    removeCustomVocab,
    reviewCustomVocab,
    exerciseProgressMap,
    stats,
    theme,
    todayReviewedCount,
    saveExerciseAttempt,
    resetExerciseSet,
    recordMockExamResult,
    setTheme,
    resetAllProgress,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
};

export function useStudy(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) {
    throw new Error('useStudy must be used within a StudyProvider');
  }
  return ctx;
}

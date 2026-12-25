import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Filter,
  Keyboard,
  Layers,
  RefreshCw,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  QuestionAttemptResult,
  TOPIC_LABELS_VI,
  VocabTopic,
} from '../types';
import { isDueForReview, SM2Quality } from '../lib/sm2';
import { FlashcardView } from '../components/FlashcardView';
import { QuestionRenderer } from '../components/questions/QuestionRenderer';

type StudyMode = 'flashcard' | 'spelling';
type QueueFilter = 'due' | 'all';

export const VocabStudyPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { vocabList, progressMap, reviewWord, toggleBookmark } = useStudy();

  const initialMode =
    searchParams.get('mode') === 'spelling' ? 'spelling' : 'flashcard';
  const [mode, setMode] = useState<StudyMode>(initialMode);
  const [selectedTopic, setSelectedTopic] = useState<VocabTopic | 'all'>('all');
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('due');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionIds, setSessionIds] = useState<string[]>([]);
  const [sessionDoneCount, setSessionDoneCount] = useState(0);

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'flashcard' || paramMode === 'spelling') {
      setMode(paramMode);
    }
  }, [searchParams]);

  // Danh sách chủ đề có trong dữ liệu kèm số lượng từ
  const topicCounts = useMemo(() => {
    const counts: Record<string, number> = { all: vocabList.length };
    for (const item of vocabList) {
      counts[item.topic] = (counts[item.topic] ?? 0) + 1;
    }
    return counts;
  }, [vocabList]);

  // Khởi tạo danh sách từ cho phiên học mỗi khi người dùng đổi bộ lọc Chủ đề hoặc Chế độ hàng đợi
  const buildSessionQueue = (topic: VocabTopic | 'all', filter: QueueFilter) => {
    const now = new Date();
    const byTopic =
      topic === 'all'
        ? vocabList
        : vocabList.filter((item) => item.topic === topic);

    const filtered =
      filter === 'due'
        ? byTopic.filter((item) => isDueForReview(progressMap[item.id], now))
        : byTopic;

    // Ưu tiên từ hay sai lên trước, tiếp đến là từ mới
    const sorted = [...filtered].sort((a, b) => {
      const pa = progressMap[a.id];
      const pb = progressMap[b.id];
      const wrongDiff = (pb?.wrongCount ?? 0) - (pa?.wrongCount ?? 0);
      if (wrongDiff !== 0) return wrongDiff;
      return a.id.localeCompare(b.id);
    });

    setSessionIds(sorted.map((w) => w.id));
    setCurrentIndex(0);
    setSessionDoneCount(0);
  };

  useEffect(() => {
    buildSessionQueue(selectedTopic, queueFilter);
    // Chỉ tạo lại queue khi đổi chủ đề, bộ lọc hàng đợi, hoặc danh sách gốc nạp xong
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTopic, queueFilter, vocabList]);

  const vocabMap = useMemo(
    () => new Map(vocabList.map((w) => [w.id, w])),
    [vocabList]
  );

  const currentQuestion = sessionIds[currentIndex]
    ? vocabMap.get(sessionIds[currentIndex])
    : undefined;

  const handleModeChange = (nextMode: StudyMode) => {
    setMode(nextMode);
    setSearchParams({ mode: nextMode }, { replace: true });
  };

  const advanceCard = (wordId: string, quality: SM2Quality) => {
    setSessionDoneCount((c) => c + 1);
    if (quality < 3) {
      // Từ sai: đẩy xuống cuối hàng đợi phiên hiện tại để học viên gặp lại ngay trong phiên!
      setSessionIds((prev) => [...prev, wordId]);
    }
    setCurrentIndex((idx) => idx + 1);
  };

  const handleFlashcardRate = async (quality: SM2Quality) => {
    if (!currentQuestion) return;
    await reviewWord(currentQuestion.id, quality);
    advanceCard(currentQuestion.id, quality);
  };

  const handleSpellingAnswer = async (result: QuestionAttemptResult) => {
    await reviewWord(
      result.questionId,
      result.sm2Quality ?? (result.isCorrect ? 5 : 1)
    );
  };

  const handleSpellingNext = () => {
    if (!currentQuestion) return;
    const latestProgress = progressMap[currentQuestion.id];
    const wasWrong = latestProgress && latestProgress.repetitions === 0;
    advanceCard(currentQuestion.id, wasWrong ? 1 : 5);
  };

  const isSessionFinished =
    sessionIds.length === 0 || currentIndex >= sessionIds.length;

  return (
    <div className="space-y-4">
      {/* Chuyển đổi 2 chế độ: Flashcard vs Gõ từ */}
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => handleModeChange('flashcard')}
          className={`py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition ${
            mode === 'flashcard'
              ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Flashcard</span>
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('spelling')}
          className={`py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition ${
            mode === 'spelling'
              ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Keyboard className="w-4 h-4" />
          <span>Gõ từ (Part 6)</span>
        </button>
      </div>

      {/* Bộ lọc Chủ đề cuộn ngang tiện lợi trên điện thoại */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1 font-medium">
            <Filter className="w-3.5 h-3.5" />
            Lọc theo chủ đề
          </span>

          <div className="inline-flex rounded-lg bg-slate-200/70 dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setQueueFilter('due')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                queueFilter === 'due'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-2xs'
                  : 'text-slate-500'
              }`}
            >
              Cần ôn SM-2
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                queueFilter === 'all'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-2xs'
                  : 'text-slate-500'
              }`}
            >
              Tất cả ({topicCounts[selectedTopic] ?? 0})
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedTopic('all')}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              selectedTopic === 'all'
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            Tất cả ({vocabList.length})
          </button>

          {(Object.keys(TOPIC_LABELS_VI) as VocabTopic[]).map((topicKey) => {
            const count = topicCounts[topicKey] ?? 0;
            if (count === 0) return null;
            return (
              <button
                key={topicKey}
                type="button"
                onClick={() => setSelectedTopic(topicKey)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                  selectedTopic === topicKey
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                {TOPIC_LABELS_VI[topicKey]} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Thanh tiến trình phiên học */}
      {!isSessionFinished && currentQuestion && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Thẻ <strong>{currentIndex + 1}</strong> / {sessionIds.length}
            </span>
            <span>Đã hoàn thành: {sessionDoneCount} lượt</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              style={{
                width: `${Math.min(
                  100,
                  Math.round(((currentIndex + 1) / sessionIds.length) * 100)
                )}%`,
              }}
              className="h-full bg-teal-600 rounded-full transition-all duration-300"
            />
          </div>
        </div>
      )}

      {/* Nội dung thẻ học hoặc thông báo hoàn tất */}
      {isSessionFinished || !currentQuestion ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              {sessionDoneCount > 0
                ? 'Hoàn thành phiên ôn tập!'
                : 'Không còn từ nào đến hạn cần ôn'}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {queueFilter === 'due'
                ? 'Các từ bạn đã nhớ rõ sẽ tự động quay lại đúng ngày theo thuật toán SM-2.'
                : 'Bạn đã luyện hết tất cả các từ trong chủ đề này.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
            <button
              type="button"
              onClick={() => {
                setQueueFilter('all');
                buildSessionQueue(selectedTopic, 'all');
              }}
              className="py-3 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Ôn lại toàn bộ chủ đề này</span>
            </button>
          </div>
        </div>
      ) : mode === 'flashcard' ? (
        <FlashcardView
          question={currentQuestion}
          progress={progressMap[currentQuestion.id]}
          onRate={handleFlashcardRate}
          onToggleBookmark={toggleBookmark}
          onSwitchToSpelling={() => handleModeChange('spelling')}
        />
      ) : (
        <QuestionRenderer
          question={currentQuestion}
          onAnswer={handleSpellingAnswer}
          isBookmarked={Boolean(progressMap[currentQuestion.id]?.isBookmarked)}
          onToggleBookmark={toggleBookmark}
          onNext={handleSpellingNext}
        />
      )}
    </div>
  );
};

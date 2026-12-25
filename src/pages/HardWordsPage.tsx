import React, { useState } from 'react';
import { Bookmark, Keyboard, Layers, Play, Star } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { QuestionAttemptResult, TOPIC_LABELS_VI } from '../types';
import { SM2Quality } from '../lib/sm2';
import { SpeakButton } from '../components/SpeakButton';
import { FlashcardView } from '../components/FlashcardView';
import { QuestionRenderer } from '../components/questions/QuestionRenderer';

export const HardWordsPage: React.FC = () => {
  const { hardWords, progressMap, reviewWord, toggleBookmark } = useStudy();
  const [practiceMode, setPracticeMode] = useState<'none' | 'flashcard' | 'spelling'>('none');
  const [currentIdx, setCurrentIdx] = useState(0);

  const activeWord = hardWords[currentIdx];

  if (practiceMode !== 'none' && hardWords.length > 0 && activeWord) {
    const nextOrExit = () => {
      if (currentIdx + 1 >= hardWords.length) {
        setPracticeMode('none');
        setCurrentIdx(0);
      } else {
        setCurrentIdx((i) => i + 1);
      }
    };

    const handleRate = async (q: SM2Quality) => {
      await reviewWord(activeWord.id, q);
      nextOrExit();
    };

    const handleSpelling = async (res: QuestionAttemptResult) => {
      await reviewWord(res.questionId, res.sm2Quality ?? (res.isCorrect ? 5 : 1));
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-rose-600 dark:text-rose-400">
            Ôn Sổ từ khó ({currentIdx + 1}/{hardWords.length})
          </span>
          <button
            type="button"
            onClick={() => {
              setPracticeMode('none');
              setCurrentIdx(0);
            }}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
          >
            Thoát ôn tập
          </button>
        </div>

        {practiceMode === 'flashcard' ? (
          <FlashcardView
            question={activeWord}
            progress={progressMap[activeWord.id]}
            onRate={handleRate}
            onToggleBookmark={toggleBookmark}
          />
        ) : (
          <QuestionRenderer
            question={activeWord}
            onAnswer={handleSpelling}
            isBookmarked={Boolean(progressMap[activeWord.id]?.isBookmarked)}
            onToggleBookmark={toggleBookmark}
            onNext={nextOrExit}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <Bookmark className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Sổ từ khó ({hardWords.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Tự động gom các từ bạn trả lời sai từ 2 lần trở lên, hệ số dễ thấp hoặc từ bạn bấm
              ngôi sao đánh dấu khi học.
            </p>
          </div>
        </div>

        {hardWords.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setCurrentIdx(0);
                setPracticeMode('flashcard');
              }}
              className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Ôn Flashcard</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCurrentIdx(0);
                setPracticeMode('spelling');
              }}
              className="py-2.5 px-3 rounded-xl bg-slate-900 dark:bg-slate-800 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>Luyện Gõ lại</span>
            </button>
          </div>
        )}
      </div>

      {hardWords.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
          <Play className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="font-semibold text-slate-700 dark:text-slate-200">
            Chưa có từ nào trong Sổ từ khó
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Khi học từ vựng, hãy chạm vào biểu tượng ngôi sao ⭐ hoặc những từ bạn hay gõ sai sẽ tự
            động xuất hiện tại đây.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {hardWords.map((word) => {
            const p = progressMap[word.id];
            return (
              <div
                key={word.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        {word.answer}
                      </h3>
                      <span className="text-sm font-medium text-teal-700 dark:text-teal-300">
                        {word.meaning_vi}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {TOPIC_LABELS_VI[word.topic]} • Sai {p?.wrongCount ?? 0} lần • Đúng{' '}
                      {p?.rightCount ?? 0} lần
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <SpeakButton text={word.answer} size="sm" />
                    <button
                      type="button"
                      onClick={() => toggleBookmark(word.id)}
                      title="Đổi trạng thái đánh dấu sao"
                      className={`p-1.5 rounded-lg ${
                        p?.isBookmarked
                          ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
                          : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${p?.isBookmarked ? 'fill-amber-400' : ''}`} />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300">
                  Định nghĩa: “{word.prompt}”
                </p>
                <p className="text-xs italic text-slate-500 dark:text-slate-400">
                  Ví dụ: “{word.example}”
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

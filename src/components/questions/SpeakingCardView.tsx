import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Megaphone,
  Mic,
} from 'lucide-react';
import { QuestionRendererProps, SpeakingCardQuestion } from '../../types';
import { SpeakButton } from '../SpeakButton';

/**
 * Component Luyện nói hỏi – đáp theo cặp (Speaking Part 2 Cards, trang 51–55):
 * - Hiển thị Thẻ A (Poster thông tin) & Thẻ B (5 gợi ý đặt câu hỏi)
 * - Cho phép bật/tắt câu hỏi mẫu & câu trả lời mẫu từng dòng hoặc tất cả, kèm nút nghe giọng Anh-Anh (en-GB).
 */
export const SpeakingCardView: React.FC<
  QuestionRendererProps<SpeakingCardQuestion>
> = ({ question, onAnswer, savedAttempt }) => {
  const [revealedIndices, setRevealedIndices] = useState<Record<number, boolean>>({});
  const [hidePosterForRoleB, setHidePosterForRoleB] = useState(false);

  const isCompleted = Boolean(savedAttempt?.isCorrect);

  const toggleCue = (idx: number) => {
    setRevealedIndices((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const revealAll = () => {
    const next: Record<number, boolean> = {};
    question.cues.forEach((_, idx) => {
      next[idx] = true;
    });
    setRevealedIndices(next);
  };

  const handleMarkPracticed = () => {
    revealAll();
    onAnswer({
      questionId: question.id,
      userAnswer: 'practiced',
      isCorrect: true,
    });
  };

  return (
    <div className="space-y-4">
      {/* Thẻ A: Poster Thông tin */}
      <div className="bg-amber-50/70 dark:bg-slate-900 rounded-2xl border-2 border-amber-300/80 dark:border-slate-700 p-5 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            <Megaphone className="w-4 h-4" />
            <span>Card A • Thẻ Thông tin (Vai Trả lời)</span>
          </span>

          <button
            type="button"
            onClick={() => setHidePosterForRoleB((h) => !h)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400"
          >
            {hidePosterForRoleB ? (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Hiện Poster</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Che để tập đặt câu hỏi</span>
              </>
            )}
          </button>
        </div>

        <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
          {question.posterTitle}
        </h3>

        {!hidePosterForRoleB ? (
          <ul className="space-y-1.5 text-sm sm:text-base text-slate-800 dark:text-slate-100 font-medium">
            {question.posterLines.map((line, idx) => (
              <li
                key={idx}
                className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-amber-200/60 dark:border-slate-700"
              >
                {line}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs italic text-slate-500 dark:text-slate-400 py-2">
            Đã tạm che thông tin Poster để bạn đóng vai Thí sinh B tự đặt 5 câu hỏi bên dưới.
          </p>
        )}
      </div>

      {/* Thẻ B: 5 Gợi ý đặt câu hỏi */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            <HelpCircle className="w-4 h-4" />
            <span>Card B • 5 Gợi ý Đặt câu hỏi (Vai Hỏi)</span>
          </span>

          <button
            type="button"
            onClick={revealAll}
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
          >
            Mở cả 5 câu mẫu
          </button>
        </div>

        <div className="space-y-3">
          {question.cues.map((item, idx) => {
            const isShown = Boolean(revealedIndices[idx]) || isCompleted;
            return (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono font-bold text-base text-slate-900 dark:text-white">
                      ♦ {item.cue}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Gợi ý: {item.meaning_vi}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCue(idx)}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-semibold text-teal-700 dark:text-teal-300 shrink-0"
                  >
                    {isShown ? 'Ẩn mẫu' : 'Xem câu mẫu'}
                  </button>
                </div>

                {isShown && (
                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 space-y-2 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase text-teal-700 dark:text-teal-400">
                          Hỏi (B):
                        </span>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          “{item.modelQuestion}”
                        </p>
                      </div>
                      <SpeakButton text={item.modelQuestion} size="sm" />
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                          Đáp (A):
                        </span>
                        <p className="text-slate-700 dark:text-slate-200">
                          “{item.modelAnswer}”
                        </p>
                      </div>
                      <SpeakButton text={item.modelAnswer} size="sm" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Nút hoàn thành luyện nói thẻ này */}
        {!isCompleted ? (
          <button
            type="button"
            onClick={handleMarkPracticed}
            className="w-full py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-xs transition active:scale-[0.99]"
          >
            <Mic className="w-4 h-4" />
            <span>Đã đọc to & hoàn thành luyện tập thẻ này</span>
          </button>
        ) : (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Đã hoàn thành luyện nói cả 5 cặp câu hỏi – trả lời!</span>
          </div>
        )}
      </div>
    </div>
  );
};

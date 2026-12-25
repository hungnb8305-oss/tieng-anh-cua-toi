import React, { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Keyboard, RotateCw, Sparkles, Star } from 'lucide-react';
import {
  DefinitionSpellingQuestion,
  TOPIC_LABELS_VI,
  WordProgress,
} from '../types';
import { calculateNextSM2, SM2Quality } from '../lib/sm2';
import { SpeakButton } from './SpeakButton';

interface FlashcardViewProps {
  question: DefinitionSpellingQuestion;
  progress?: WordProgress;
  onRate: (quality: SM2Quality) => void;
  onToggleBookmark: (wordId: string) => void;
  onSwitchToSpelling?: () => void;
}

export const FlashcardView: React.FC<FlashcardViewProps> = ({
  question,
  progress,
  onRate,
  onToggleBookmark,
  onSwitchToSpelling,
}) => {
  const [flipped, setFlipped] = useState(false);
  const [showPromptHint, setShowPromptHint] = useState(false);
  const [showExampleHint, setShowExampleHint] = useState(false);

  const hasPromptHint = Boolean(
    question.prompt_pronunciation_vi || question.prompt_vi
  );
  const hasExampleHint = Boolean(
    question.example_pronunciation_vi || question.example_vi
  );

  useEffect(() => {
    setFlipped(false);
    setShowPromptHint(false);
    setShowExampleHint(false);
  }, [question.id]);

  const maskedPattern = useMemo(() => {
    const remaining = Math.max(0, question.length - question.hint.length);
    const blanks = Array(remaining).fill('_').join(' ');
    return question.hint ? `${question.hint} ${blanks}` : blanks;
  }, [question.hint, question.length]);

  const previewHard = useMemo(
    () => calculateNextSM2(progress, 3).intervalDays,
    [progress]
  );
  const previewGood = useMemo(
    () => calculateNextSM2(progress, 5).intervalDays,
    [progress]
  );

  const isBookmarked = Boolean(progress?.isBookmarked);

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        onClick={() => setFlipped((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setFlipped((prev) => !prev);
          }
        }}
        className="min-h-[340px] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 flex flex-col justify-between cursor-pointer select-none transition hover:border-teal-400/70 dark:hover:border-teal-600/60"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-xs font-semibold">
              {TOPIC_LABELS_VI[question.topic] ?? question.topic}
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-500">
              {flipped ? 'Mặt sau • Đáp án' : 'Flashcard • Chạm để lật'}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleBookmark(question.id);
            }}
            title={isBookmarked ? 'Bỏ khỏi Sổ từ khó' : 'Lưu vào Sổ từ khó'}
            className={`p-2 rounded-xl transition ${
              isBookmarked
                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
                : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Star className={`w-5 h-5 ${isBookmarked ? 'fill-amber-400' : ''}`} />
          </button>
        </div>

        {!flipped ? (
          <div className="py-6 space-y-5 text-center">
            <div className="space-y-3">
              <p className="text-xl sm:text-2xl font-semibold leading-relaxed text-slate-900 dark:text-white">
                “{question.prompt}”
              </p>

              {hasPromptHint && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                  className="space-y-2 cursor-default"
                >
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPromptHint((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50/90 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 border border-teal-200/70 dark:border-teal-800/70 transition"
                    >
                      {showPromptHint ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Ẩn gợi ý</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Hiện gợi ý đọc &amp; dịch</span>
                        </>
                      )}
                    </button>

                    {question.prompt_vi && (
                      <SpeakButton text={question.prompt} label="Nghe câu" size="sm" />
                    )}
                  </div>

                  {showPromptHint && (
                    <div className="max-w-lg mx-auto rounded-xl bg-slate-50 dark:bg-slate-800/75 border border-slate-200/80 dark:border-slate-700/80 px-3.5 py-2.5 space-y-1.5 text-sm text-left">
                      {question.prompt_pronunciation_vi && (
                        <p className="text-amber-700 dark:text-amber-300 font-medium leading-relaxed">
                          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mr-1.5">
                            Cách đọc:
                          </span>
                          {question.prompt_pronunciation_vi}
                        </p>
                      )}
                      {question.prompt_vi && (
                        <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mr-1.5">
                            Dịch nghĩa:
                          </span>
                          {question.prompt_vi}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="inline-flex flex-col items-center gap-1.5 px-5 py-3 rounded-2xl bg-slate-100/90 dark:bg-slate-800/80">
              <span className="font-mono text-xl sm:text-2xl font-bold tracking-wider text-teal-700 dark:text-teal-300">
                {maskedPattern}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {question.hint
                  ? `Gợi ý chữ đầu “${question.hint}” • ${question.length} ký tự`
                  : `Từ ngắn • ${question.length} ký tự`}
              </span>
            </div>

            {onSwitchToSpelling && (
              <div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSwitchToSpelling();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 transition"
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>Muốn tự gõ từ này? Chuyển sang chế độ Gõ từ</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="py-4 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-teal-700 dark:text-teal-300 tracking-tight">
                    {question.answer}
                  </h3>
                  {question.answer_pronunciation_vi && (
                    <span className="font-mono text-sm sm:text-base font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-lg">
                      {question.answer_pronunciation_vi}
                    </span>
                  )}
                </div>
                <p className="text-lg font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
                  {question.meaning_vi}
                </p>
              </div>

              <SpeakButton text={question.answer} label="Phát âm" size="md" />
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-2 cursor-default"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Ví dụ
                </span>
                <SpeakButton text={question.example} size="sm" />
              </div>
              <p className="text-base text-slate-800 dark:text-slate-200 italic leading-relaxed">
                “{question.example}”
              </p>

              {hasExampleHint && (
                <div className="pt-0.5 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setShowExampleHint((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-teal-700 dark:text-teal-300 bg-white hover:bg-teal-50 dark:bg-slate-900/80 dark:hover:bg-slate-900 border border-teal-200/70 dark:border-teal-800/70 transition"
                  >
                    {showExampleHint ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Ẩn gợi ý ví dụ</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Hiện gợi ý đọc &amp; dịch ví dụ</span>
                      </>
                    )}
                  </button>

                  {showExampleHint && (
                    <div className="rounded-xl bg-white dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 px-3 py-2 space-y-1 text-sm">
                      {question.example_pronunciation_vi && (
                        <p className="text-amber-700 dark:text-amber-300 font-medium leading-relaxed">
                          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mr-1.5">
                            Cách đọc:
                          </span>
                          {question.example_pronunciation_vi}
                        </p>
                      )}
                      {question.example_vi && (
                        <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500 mr-1.5">
                            Dịch nghĩa:
                          </span>
                          {question.example_vi}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
              <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
              <p>{question.explanation_vi}</p>
            </div>

            {question.alt_prompts && question.alt_prompts.length > 0 && (
              <div className="pt-1 text-xs text-slate-500 dark:text-slate-400 space-y-1">
                <p className="font-semibold">Cách hỏi khác trong đề:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {question.alt_prompts.slice(0, 2).map((alt, i) => (
                    <li key={i}>{alt}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-slate-400 dark:text-slate-500 pt-2">
          <span>
            {question.source_page > 0 ? `Trang ${question.source_page}` : 'Từ vựng cập nhật'}
            {question.merged_from_numbers && question.merged_from_numbers.length > 1
              ? ` • Gộp ${question.merged_from_numbers.length} câu`
              : ''}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-teal-700 dark:text-teal-400">
            <RotateCw className="w-3.5 h-3.5" />
            {flipped ? 'Chạm để xem lại định nghĩa' : 'Chạm vào thẻ để lật đáp án'}
          </span>
        </div>
      </div>

      {!flipped ? (
        <button
          type="button"
          onClick={() => setFlipped(true)}
          className="w-full py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-base shadow-sm transition active:scale-[0.99]"
        >
          Lật xem đáp án
        </button>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-center text-slate-500 dark:text-slate-400">
            Bạn nhớ từ này ở mức nào? (Lịch ôn tập SM-2)
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => onRate(1)}
              className="py-3 px-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 flex flex-col items-center gap-0.5 transition active:scale-95"
            >
              <span className="font-bold text-sm">Chưa nhớ</span>
              <span className="text-[11px] opacity-80">Ôn sau 10p</span>
            </button>

            <button
              type="button"
              onClick={() => onRate(3)}
              className="py-3 px-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300 flex flex-col items-center gap-0.5 transition active:scale-95"
            >
              <span className="font-bold text-sm">Hơi khó</span>
              <span className="text-[11px] opacity-80">{previewHard} ngày</span>
            </button>

            <button
              type="button"
              onClick={() => onRate(5)}
              className="py-3 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 flex flex-col items-center gap-0.5 transition active:scale-95"
            >
              <span className="font-bold text-sm">Đã nhớ rõ</span>
              <span className="text-[11px] opacity-80">{previewGood} ngày</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

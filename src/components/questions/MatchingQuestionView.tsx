import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { MatchingQuestion, QuestionRendererProps } from '../../types';
import { gradeMcqAnswer } from '../../lib/grading';

export const MatchingQuestionView: React.FC<
  QuestionRendererProps<MatchingQuestion>
> = ({
  question,
  onAnswer,
  disabled = false,
  savedAttempt,
  usedOptionIds = [],
}) => {
  const [expanded, setExpanded] = useState(false);
  const selectedId = savedAttempt?.userAnswer;
  const isAnswered = Boolean(savedAttempt);

  const handleSelect = (optionId: string) => {
    if (disabled || isAnswered) return;
    const isCorrect = gradeMcqAnswer(optionId, question.answer);
    onAnswer({
      questionId: question.id,
      userAnswer: optionId,
      isCorrect,
    });
    setExpanded(false);
  };

  const correctOption = question.options.find((o) => o.id === question.answer);
  const selectedOption = question.options.find((o) => o.id === selectedId);

  return (
    <div
      id={`q-${question.numberLabel ?? question.id}`}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5 shadow-2xs"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold">
            {question.type === 'dialogue_match'
              ? `Lời thoại (${question.numberLabel})`
              : `Câu ${question.numberLabel}`}
          </span>
          {question.type === 'matching' && (
            <p className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-snug pt-0.5">
              {question.prompt}
            </p>
          )}
        </div>

        {!isAnswered && (
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 text-xs font-semibold"
          >
            <span>{expanded ? 'Ẩn A–H' : 'Xem A–H'}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {question.options.map((opt) => {
          const isThisSelected = selectedId === opt.id;
          const isThisCorrect = opt.id === question.answer;
          const isUsedElsewhere =
            !isAnswered && usedOptionIds.includes(opt.id);

          let chipClass =
            'bg-slate-100 hover:bg-teal-50 dark:bg-slate-800 dark:hover:bg-teal-950/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100';

          if (isAnswered) {
            if (isThisCorrect) {
              chipClass =
                'bg-emerald-600 border-emerald-600 text-white shadow-xs';
            } else if (isThisSelected && !isThisCorrect) {
              chipClass = 'bg-rose-600 border-rose-600 text-white';
            } else {
              chipClass =
                'bg-slate-50 dark:bg-slate-900 border-slate-200/60 dark:border-slate-800 text-slate-400 dark:text-slate-600';
            }
          } else if (isUsedElsewhere) {
            chipClass =
              'bg-slate-50 dark:bg-slate-900 border-dashed border-slate-300 dark:border-slate-700 text-slate-400 dark:text-slate-500';
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled || isAnswered}
              onClick={() => handleSelect(opt.id)}
              title={isUsedElsewhere ? `Đáp án ${opt.id} đã được chọn ở câu khác` : opt.text}
              className={`w-10 h-10 rounded-xl border font-bold text-sm flex items-center justify-center transition active:scale-95 ${chipClass}`}
            >
              {opt.id}
            </button>
          );
        })}
      </div>

      {expanded && !isAnswered && (
        <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          {question.options.map((opt) => {
            const isUsedElsewhere = usedOptionIds.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelect(opt.id)}
                className={`w-full text-left p-2.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 transition ${
                  isUsedElsewhere
                    ? 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/60 dark:border-slate-800 text-slate-400'
                    : 'bg-slate-50 hover:bg-teal-50/70 dark:bg-slate-800/70 dark:hover:bg-teal-950/40 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                }`}
              >
                <span className="w-6 h-6 rounded-md bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 font-bold text-xs flex items-center justify-center shrink-0">
                  {opt.id}
                </span>
                <span className="flex-1 whitespace-pre-line leading-snug">
                  {opt.text}
                </span>
                {isUsedElsewhere && (
                  <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 shrink-0">
                    Đã dùng
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {isAnswered && (
        <div className="space-y-2">
          {selectedOption && !savedAttempt?.isCorrect && (
            <div className="p-2.5 rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/60 text-xs sm:text-sm flex items-start gap-2 text-rose-800 dark:text-rose-200">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Bạn chọn <strong>{selectedOption.id}</strong>: “{selectedOption.text}”
              </span>
            </div>
          )}

          {correctOption && (
            <div className="p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/60 text-xs sm:text-sm flex items-start gap-2 text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span className="whitespace-pre-line">
                Đáp án <strong>{correctOption.id}</strong>: “{correctOption.text}”
              </span>
            </div>
          )}

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs sm:text-sm flex items-start gap-2 text-slate-700 dark:text-slate-200 leading-relaxed">
            <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
            <span>{question.explanation_vi}</span>
          </div>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { Sparkles } from 'lucide-react';
import { McqQuestion, QuestionRendererProps } from '../../types';
import { gradeMcqAnswer } from '../../lib/grading';

/**
 * Component gọn cho Reading Part 4:
 * - `true_false_ns`: A. Right | B. Wrong | C. Doesn't say
 * - `who_mcq`: A. Ivan | B. Oleg | C. Josef
 */
export const TrueFalseWhoQuestionView: React.FC<
  QuestionRendererProps<McqQuestion>
> = ({ question, onAnswer, disabled = false, savedAttempt }) => {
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
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-2xs">
      <div className="flex items-start gap-2.5">
        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold shrink-0 mt-0.5">
          {question.numberLabel}
        </span>
        <p className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
          {question.prompt}
        </p>
      </div>

      {/* 3 nút nằm ngang vừa vặn ngón tay trên điện thoại */}
      <div className="grid grid-cols-3 gap-2">
        {question.options.map((opt) => {
          const isThisSelected = selectedId === opt.id;
          const isThisCorrect = opt.id === question.answer;

          let cls =
            'bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200';
          if (isAnswered) {
            if (isThisCorrect) {
              cls =
                'bg-emerald-600 border-emerald-600 text-white font-bold shadow-xs';
            } else if (isThisSelected && !isThisCorrect) {
              cls = 'bg-rose-600 border-rose-600 text-white font-bold';
            } else {
              cls =
                'bg-slate-50 dark:bg-slate-900 border-slate-200/60 dark:border-slate-800 text-slate-400 dark:text-slate-600';
            }
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled || isAnswered}
              onClick={() => handleSelect(opt.id)}
              className={`py-2.5 px-2 rounded-xl border text-xs sm:text-sm font-medium text-center transition active:scale-95 ${cls}`}
            >
              <span className="opacity-75 mr-1">{opt.id}.</span>
              <span>{opt.text}</span>
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div
          className={`p-3 rounded-xl text-xs sm:text-sm flex items-start gap-2 leading-relaxed ${
            savedAttempt?.isCorrect
              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
              : 'bg-amber-50/80 dark:bg-amber-950/30 text-slate-800 dark:text-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">
              {savedAttempt?.isCorrect
                ? 'Chính xác! '
                : `Đáp án đúng: ${question.answer}. `}
            </span>
            <span>{question.explanation_vi}</span>
          </div>
        </div>
      )}
    </div>
  );
};

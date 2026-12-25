import React from 'react';
import { CheckCircle2, MessageCircle, Sparkles, XCircle } from 'lucide-react';
import { McqQuestion, QuestionRendererProps } from '../../types';
import { gradeMcqAnswer } from '../../lib/grading';
import { SpeakButton } from '../SpeakButton';

/**
 * Component hiển thị câu hỏi trắc nghiệm 3 lựa chọn A/B/C cho:
 * - `mcq_gap` (Reading Part 2 & Part 5)
 * - `mcq_response` (Reading Part 3a - Hội thoại ngắn 2 lượt)
 */
export const McqQuestionView: React.FC<QuestionRendererProps<McqQuestion>> = ({
  question,
  onAnswer,
  disabled = false,
  savedAttempt,
}) => {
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

  const isResponseType = question.type === 'mcq_response';

  return (
    <div
      id={`q-${question.numberLabel ?? question.id}`}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5 shadow-2xs"
    >
      {/* Tiêu đề số câu + lời thoại / câu đề */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold">
            Câu {question.numberLabel ?? question.id}
          </span>

          {isResponseType && <SpeakButton text={question.prompt} size="sm" />}
        </div>

        {isResponseType ? (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl rounded-tl-sm bg-teal-50/80 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-900/50">
            <MessageCircle className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-1" />
            <p className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-snug">
              “{question.prompt}”
            </p>
          </div>
        ) : (
          <p className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-relaxed">
            {question.prompt}
          </p>
        )}
      </div>

      {/* 3 lựa chọn A / B / C */}
      <div className="grid grid-cols-1 gap-2">
        {question.options.map((opt) => {
          const isThisSelected = selectedId === opt.id;
          const isThisCorrect = opt.id === question.answer;

          let btnStyle =
            'bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100';

          if (isAnswered) {
            if (isThisCorrect) {
              btnStyle =
                'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold';
            } else if (isThisSelected && !isThisCorrect) {
              btnStyle =
                'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
            } else {
              btnStyle =
                'bg-slate-50/50 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800 text-slate-400 dark:text-slate-500';
            }
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled || isAnswered}
              onClick={() => handleSelect(opt.id)}
              className={`w-full text-left px-3.5 py-3 rounded-xl border flex items-center justify-between gap-3 transition active:scale-[0.99] ${btnStyle}`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                    isAnswered && isThisCorrect
                      ? 'bg-emerald-600 text-white'
                      : isAnswered && isThisSelected && !isThisCorrect
                      ? 'bg-rose-600 text-white'
                      : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600'
                  }`}
                >
                  {opt.id}
                </span>
                <span className="text-base leading-snug">{opt.text}</span>
              </div>

              {isAnswered && isThisCorrect && (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              {isAnswered && isThisSelected && !isThisCorrect && (
                <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {/* Giải thích ngắn bằng tiếng Việt ngay sau khi chọn */}
      {isAnswered && (
        <div
          className={`p-3.5 rounded-xl text-sm flex items-start gap-2 leading-relaxed ${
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
                : `Đáp án đúng là ${question.answer}. `}
            </span>
            <span>{question.explanation_vi}</span>
          </div>
        </div>
      )}
    </div>
  );
};

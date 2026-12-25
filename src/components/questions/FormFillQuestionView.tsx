import React, { useEffect, useState } from 'react';
import { CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { FormFillQuestion, QuestionRendererProps } from '../../types';
import { gradeFormFillAnswer } from '../../lib/grading';

/**
 * Component điền thông tin vào từng dòng của biểu mẫu (Part 7 Form Fill, câu 51–55).
 */
export const FormFillQuestionView: React.FC<
  QuestionRendererProps<FormFillQuestion>
> = ({ question, onAnswer, disabled = false, savedAttempt }) => {
  const [input, setInput] = useState(savedAttempt?.userAnswer ?? '');

  useEffect(() => {
    setInput(savedAttempt?.userAnswer ?? '');
  }, [savedAttempt, question.id]);

  const isAnswered = Boolean(savedAttempt);
  const primaryAnswer = question.answer[0] ?? '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled || isAnswered || !input.trim()) return;

    const graded = gradeFormFillAnswer(
      input,
      question.answer,
      question.prefixUnit,
      question.suffixUnit
    );
    onAnswer({
      questionId: question.id,
      userAnswer: input.trim(),
      isCorrect: graded.isCorrect,
    });
  };

  return (
    <div
      id={`q-${question.numberLabel ?? question.id}`}
      className="p-4 border-b last:border-b-0 border-slate-200 dark:border-slate-800 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={`input-${question.id}`}
          className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2"
        >
          <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 text-xs font-extrabold">
            {question.numberLabel}
          </span>
          <span>{question.fieldLabel}</span>
        </label>
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        {question.prefixUnit && (
          <span className="text-base font-bold text-slate-600 dark:text-slate-300 pl-1">
            {question.prefixUnit}
          </span>
        )}

        <input
          id={`input-${question.id}`}
          type="text"
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled || isAnswered}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Điền thông tin..."
          className={`flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border text-base font-semibold focus:outline-none focus:ring-2 focus:ring-teal-600 ${
            isAnswered
              ? savedAttempt?.isCorrect
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-800 dark:text-rose-200'
              : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white'
          }`}
        />

        {question.suffixUnit && (
          <span className="text-sm font-semibold text-slate-600 dark:text-slate-300 shrink-0">
            {question.suffixUnit}
          </span>
        )}

        {!isAnswered ? (
          <button
            type="submit"
            disabled={!input.trim()}
            className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold disabled:opacity-40 shrink-0 transition"
          >
            Chấm
          </button>
        ) : savedAttempt?.isCorrect ? (
          <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
        ) : (
          <XCircle className="w-6 h-6 text-rose-600 dark:text-rose-400 shrink-0" />
        )}
      </form>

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
                ? `Đúng (${question.prefixUnit ?? ''}${primaryAnswer}${
                    question.suffixUnit ? ` ${question.suffixUnit}` : ''
                  })! `
                : `Đáp án chuẩn: "${question.prefixUnit ?? ''}${primaryAnswer}${
                    question.suffixUnit ? ` ${question.suffixUnit}` : ''
                  }". `}
            </span>
            <span>{question.explanation_vi}</span>
          </div>
        </div>
      )}
    </div>
  );
};

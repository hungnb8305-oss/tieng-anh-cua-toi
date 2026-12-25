import React, { useEffect, useState } from 'react';
import { CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { OpenClozeQuestion, QuestionRendererProps } from '../../types';
import { gradeOpenClozeAnswer } from '../../lib/grading';

/**
 * Component điền 1 từ vào chỗ trống của thư/email (Part 7 - Open Cloze, câu 41-50).
 */
export const OpenClozeQuestionView: React.FC<
  QuestionRendererProps<OpenClozeQuestion>
> = ({ question, onAnswer, disabled = false, savedAttempt }) => {
  const [input, setInput] = useState(savedAttempt?.userAnswer ?? '');

  useEffect(() => {
    setInput(savedAttempt?.userAnswer ?? '');
  }, [savedAttempt, question.id]);

  const isAnswered = Boolean(savedAttempt);
  const displayAccepted = Array.isArray(question.answer)
    ? question.answer.join(' / ')
    : question.answer;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled || isAnswered || !input.trim()) return;

    const graded = gradeOpenClozeAnswer(input, question.answer);
    onAnswer({
      questionId: question.id,
      userAnswer: input.trim(),
      isCorrect: graded.isCorrect,
      warningMessage: graded.warningMessage,
    });
  };

  return (
    <div
      id={`q-${question.numberLabel ?? question.id}`}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-2xs"
    >
      <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
        <span className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 text-sm font-extrabold flex items-center justify-center shrink-0">
          ({question.numberLabel})
        </span>

        <input
          type="text"
          inputMode="text"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled || isAnswered}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Nhập đúng 1 từ..."
          className={`flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border text-base font-semibold focus:outline-none focus:ring-2 focus:ring-teal-600 ${
            isAnswered
              ? savedAttempt?.isCorrect
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-800 dark:text-rose-200'
              : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white'
          }`}
        />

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
          className={`p-3 rounded-xl text-xs sm:text-sm space-y-1 leading-relaxed ${
            savedAttempt?.isCorrect
              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
              : 'bg-amber-50/80 dark:bg-amber-950/30 text-slate-800 dark:text-slate-200'
          }`}
        >
          {savedAttempt?.warningMessage && (
            <p className="font-semibold text-rose-700 dark:text-rose-300">
              {savedAttempt.warningMessage}
            </p>
          )}
          <div className="flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">
                {savedAttempt?.isCorrect
                  ? `Đúng (${displayAccepted})! `
                  : `Đáp án đúng: "${displayAccepted}". `}
              </span>
              <span>{question.explanation_vi}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

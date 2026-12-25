import React, { useState } from 'react';
import { CheckCircle2, ImageIcon, Sparkles, XCircle } from 'lucide-react';
import { McqQuestion, QuestionRendererProps } from '../../types';
import { gradeMcqAnswer } from '../../lib/grading';

/**
 * Component hiển thị câu hỏi Chọn tranh A/B/C cho Listening Part 1 (`listening_picture_mcq`):
 * - Nếu người dùng chép thêm ảnh cắt gốc vào `/public/images/listening/<questionImageFile>`,
 *   component tự động hiện bức ảnh gốc ở đầu câu hỏi.
 * - Khi chưa có ảnh, hiển thị 3 thẻ minh họa bằng chữ to rõ + mô tả hình vẽ tiếng Việt (`visualHintVi`)
 *   để người học vẫn làm bài trơn tru trên điện thoại.
 */
export const ListeningPictureMcqView: React.FC<
  QuestionRendererProps<McqQuestion>
> = ({ question, onAnswer, disabled = false, savedAttempt }) => {
  const [hasExternalImg, setHasExternalImg] = useState(
    Boolean(question.questionImageFile)
  );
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
    <div
      id={`q-${question.numberLabel ?? question.id}`}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5 shadow-2xs"
    >
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold">
            Câu {question.numberLabel ?? question.id}
          </span>
          {question.questionImageFile && !hasExternalImg && (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500">
              <ImageIcon className="w-3 h-3" />
              <span>Thẻ mô tả tranh ({question.questionImageFile})</span>
            </span>
          )}
        </div>

        <p className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-snug">
          {question.prompt}
        </p>
      </div>

      {/* Tự động hiện ảnh cắt từ PDF nếu người dùng có chép file vào public/images/listening/ */}
      {question.questionImageFile && hasExternalImg && (
        <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white">
          <img
            src={`/images/listening/${question.questionImageFile}`}
            alt={question.prompt}
            onError={() => setHasExternalImg(false)}
            className="w-full h-auto object-contain max-h-56 mx-auto"
          />
        </div>
      )}

      {/* 3 thẻ hình A / B / C */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {question.options.map((opt) => {
          const isThisSelected = selectedId === opt.id;
          const isThisCorrect = opt.id === question.answer;

          let cardStyle =
            'bg-slate-50 hover:bg-teal-50/60 dark:bg-slate-800/70 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100';

          if (isAnswered) {
            if (isThisCorrect) {
              cardStyle =
                'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200 ring-1 ring-emerald-500';
            } else if (isThisSelected && !isThisCorrect) {
              cardStyle =
                'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
            } else {
              cardStyle =
                'bg-slate-50/50 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800 text-slate-400 dark:text-slate-500';
            }
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled || isAnswered}
              onClick={() => handleSelect(opt.id)}
              className={`w-full text-left p-3.5 rounded-xl border flex flex-col justify-between gap-2 transition active:scale-[0.99] ${cardStyle}`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span
                  className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 ${
                    isAnswered && isThisCorrect
                      ? 'bg-emerald-600 text-white'
                      : isAnswered && isThisSelected && !isThisCorrect
                      ? 'bg-rose-600 text-white'
                      : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600'
                  }`}
                >
                  {opt.id}
                </span>

                {isAnswered && isThisCorrect && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                )}
                {isAnswered && isThisSelected && !isThisCorrect && (
                  <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                )}
              </div>

              <div className="space-y-1">
                <p className="font-bold text-sm sm:text-base leading-snug">
                  {opt.text}
                </p>
                {opt.visualHintVi && (
                  <p className="text-xs opacity-80 leading-relaxed">
                    🖼️ {opt.visualHintVi}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div
          className={`p-3.5 rounded-xl text-xs sm:text-sm flex items-start gap-2 leading-relaxed ${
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
                : `Đáp án gợi ý: ${question.answer}. `}
            </span>
            <span>{question.explanation_vi}</span>
          </div>
        </div>
      )}
    </div>
  );
};

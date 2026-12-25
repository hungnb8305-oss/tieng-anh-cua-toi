import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  PenTool,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  QuestionRendererProps,
  WritingQuestion,
  WritingRubricResult,
} from '../../types';
import {
  countWords,
  evaluateWordLength,
  submitWritingForGrading,
} from '../../lib/writing';
import { SpeakButton } from '../SpeakButton';

export const WritingQuestionView: React.FC<
  QuestionRendererProps<WritingQuestion>
> = ({ question, onAnswer, disabled = false, savedAttempt }) => {
  const [text, setText] = useState(savedAttempt?.userAnswer ?? '');
  const [isGrading, setIsGrading] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState<string | undefined>(
    undefined
  );

  useEffect(() => {
    setText(savedAttempt?.userAnswer ?? '');
    setFallbackNotice(undefined);
  }, [question.id, savedAttempt]);

  const wordCount = useMemo(() => countWords(text), [text]);
  const lengthStatus = useMemo(
    () => evaluateWordLength(wordCount, question.minWords, question.maxWords),
    [wordCount, question.minWords, question.maxWords]
  );

  const evaluation: WritingRubricResult | undefined =
    savedAttempt?.writingEvaluation;
  const isGraded = Boolean(evaluation);

  const handleGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled || isGrading || wordCount === 0) return;

    setIsGrading(true);
    setFallbackNotice(undefined);
    try {
      const { evaluation: result, fallbackReasonVi } =
        await submitWritingForGrading(text, question);
      setFallbackNotice(fallbackReasonVi);

      onAnswer({
        questionId: question.id,
        userAnswer: text.trim(),
        isCorrect: result.totalScore >= 10,
        writingEvaluation: result,
      });
    } finally {
      setIsGrading(false);
    }
  };

  const handleEditAgain = () => {
    onAnswer({
      questionId: question.id,
      userAnswer: text,
      isCorrect: false,
      writingEvaluation: undefined,
    });
  };

  const counterBadgeClass = {
    empty: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400',
    optimal:
      'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700',
    near_range:
      'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700',
    too_short:
      'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    too_long:
      'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-700',
  }[lengthStatus.status];

  return (
    <div className="space-y-4">
      {/* Thẻ Đề bài gốc & 3 ý bắt buộc */}
      <div className="bg-amber-50/60 dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-slate-700 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            <Mail className="w-4 h-4" />
            <span>{question.stimulusTitle ?? 'Đề bài Writing'}</span>
          </span>
          <span className="text-xs font-semibold text-slate-500">
            {question.minWords}–{question.maxWords} từ
          </span>
        </div>

        {question.stimulusText && (
          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800/90 border border-amber-200/70 dark:border-slate-700 text-sm sm:text-base text-slate-800 dark:text-slate-100 whitespace-pre-line leading-relaxed italic">
            “{question.stimulusText}”
          </div>
        )}

        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            3 ý bắt buộc cần có trong bài viết:
          </p>
          <ul className="space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            {question.requiredPoints.map((pt, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-teal-700 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Khu vực soạn bài viết + Bộ đếm từ trực tiếp */}
      <form
        onSubmit={handleGrade}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5 shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={`writing-${question.id}`}
            className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5"
          >
            <PenTool className="w-4 h-4 text-teal-600" />
            <span>Bài viết của bạn</span>
          </label>

          <span
            className={`px-3 py-1 rounded-full text-xs font-bold transition ${counterBadgeClass}`}
          >
            {wordCount} từ • {lengthStatus.labelVi}
          </span>
        </div>

        <textarea
          id={`writing-${question.id}`}
          rows={5}
          disabled={disabled || isGrading || isGraded}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Hi ${question.recipientName ?? 'friend'}, ...`}
          className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-base leading-relaxed text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-75"
        />

        {!isGraded ? (
          <button
            type="submit"
            disabled={disabled || isGrading || wordCount === 0}
            className="w-full py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-base flex items-center justify-center gap-2 shadow-xs disabled:opacity-40 transition"
          >
            {isGrading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Đang chấm bài theo 3 tiêu chí...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>Chấm bài</span>
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleEditAgain}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Chỉnh sửa & chấm lại bài viết</span>
          </button>
        )}
      </form>

      {/* Kết quả chấm 3 tiêu chí + Nhận xét tiếng Việt + Bản sửa */}
      {evaluation && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-teal-200 dark:border-teal-900/70 p-5 space-y-4 shadow-xs">
          {fallbackNotice && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2 leading-relaxed">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{fallbackNotice}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                {evaluation.source === 'claude_api'
                  ? 'Kết quả chấm từ Claude AI'
                  : 'Kết quả tự kiểm tra sơ bộ'}
              </span>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Tổng điểm: {evaluation.totalScore}/15 ({evaluation.wordCount} từ)
              </h3>
            </div>
            <CheckCircle2 className="w-7 h-7 text-teal-600 dark:text-teal-400 shrink-0" />
          </div>

          {/* 3 Tiêu chí chấm điểm */}
          <div className="grid grid-cols-1 gap-3">
            <CriterionCard
              title="1. Đủ ý yêu cầu (3 nội dung)"
              score={evaluation.contentScore}
              feedback={evaluation.contentFeedbackVi}
            />
            <CriterionCard
              title="2. Ngữ pháp & Từ vựng"
              score={evaluation.languageScore}
              feedback={evaluation.languageFeedbackVi}
            />
            <CriterionCard
              title="3. Độ dài (25–35 từ)"
              score={evaluation.lengthScore}
              feedback={evaluation.lengthFeedbackVi}
            />
          </div>

          {evaluation.overallCommentVi && (
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 italic">
              💡 {evaluation.overallCommentVi}
            </p>
          )}

          {/* Bản sửa / Bài mẫu tham khảo */}
          <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                {evaluation.source === 'claude_api'
                  ? 'Bản sửa gợi ý từ AI'
                  : 'Bài mẫu chuẩn A2 tham khảo'}{' '}
                ({countWords(evaluation.correctedText)} từ)
              </span>
              <SpeakButton text={evaluation.correctedText} label="Nghe" size="sm" />
            </div>
            <p className="text-base font-medium text-slate-900 dark:text-white leading-relaxed">
              “{evaluation.correctedText}”
            </p>
          </div>

          {/* Nếu AI đã sửa bài riêng của học viên, vẫn cho xem thêm Bài mẫu chuẩn của bộ đề */}
          {evaluation.source === 'claude_api' && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs sm:text-sm space-y-1">
              <span className="font-bold text-slate-500">
                Bài mẫu thêm ({countWords(question.sampleAnswer)} từ):
              </span>
              <p className="text-slate-700 dark:text-slate-200 italic">
                “{question.sampleAnswer}”
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const CriterionCard: React.FC<{
  title: string;
  score: number;
  feedback: string;
}> = ({ title, score, feedback }) => {
  return (
    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60 space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-sm text-slate-900 dark:text-white">
          {title}
        </span>
        <span
          className={`px-2.5 py-0.5 rounded-lg text-xs font-extrabold ${
            score >= 4
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
              : score >= 3
              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
              : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
          }`}
        >
          {score}/5
        </span>
      </div>
      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        {feedback}
      </p>
    </div>
  );
};

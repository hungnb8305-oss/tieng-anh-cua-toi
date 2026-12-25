import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Sparkles,
  Star,
  XCircle,
} from 'lucide-react';
import {
  DefinitionSpellingQuestion,
  QuestionRendererProps,
  TOPIC_LABELS_VI,
} from '../../types';
import {
  gradeSpellingAnswer,
  normalizeCompactWord,
  SpellingGradeResult,
} from '../../lib/grading';
import { SpeakButton } from '../SpeakButton';

interface DefinitionSpellingProps
  extends QuestionRendererProps<DefinitionSpellingQuestion> {
  isBookmarked?: boolean;
  onToggleBookmark?: (wordId: string) => void;
  onNext?: () => void;
}

export const DefinitionSpellingQuestionView: React.FC<DefinitionSpellingProps> = ({
  question,
  onAnswer,
  disabled = false,
  isBookmarked = false,
  onToggleBookmark,
  onNext,
}) => {
  const [input, setInput] = useState(question.hint);
  const [extraRevealed, setExtraRevealed] = useState(0);
  const [showPromptHint, setShowPromptHint] = useState(false);
  const [showExampleHint, setShowExampleHint] = useState(false);
  const [gradeResult, setGradeResult] = useState<SpellingGradeResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const hasPromptHint = Boolean(
    question.prompt_pronunciation_vi || question.prompt_vi
  );
  const hasExampleHint = Boolean(
    question.example_pronunciation_vi || question.example_vi
  );

  const compactAnswer = useMemo(
    () => question.answer.replace(/\s+/g, ''),
    [question.answer]
  );

  useEffect(() => {
    setInput(question.hint);
    setExtraRevealed(0);
    setShowPromptHint(false);
    setShowExampleHint(false);
    setGradeResult(null);
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  }, [question.id, question.hint]);

  const handleRevealLetter = () => {
    if (gradeResult || disabled) return;
    const nextRevealCount = Math.min(
      extraRevealed + 1,
      Math.max(1, compactAnswer.length - 2)
    );
    setExtraRevealed(nextRevealCount);
    const prefix = compactAnswer.slice(0, question.hint.length + nextRevealCount);
    if (!normalizeCompactWord(input).startsWith(normalizeCompactWord(prefix))) {
      setInput(prefix);
    }
    inputRef.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (gradeResult) {
      onNext?.();
      return;
    }
    if (disabled || !input.trim()) return;

    const result = gradeSpellingAnswer(
      input,
      question.answer,
      question.hint,
      extraRevealed > 0
    );
    setGradeResult(result);

    onAnswer({
      questionId: question.id,
      userAnswer: input.trim(),
      isCorrect: result.isCorrect,
      isMinorTypo: result.isMinorTypo,
      warningMessage: result.warningMessage,
      sm2Quality: result.sm2Quality,
    });
  };

  // Dựng danh sách ô chữ "_" (nếu đáp án là từ ghép có khoảng trắng như "ice cream" thì tách khoảng cách tự nhiên)
  const compactTyped = input.replace(/\s+/g, '');
  const slots = useMemo(() => {
    const items: Array<
      | { kind: 'space'; key: string }
      | { kind: 'char'; key: string; letterIndex: number; targetChar: string }
    > = [];
    let letterIdx = 0;
    for (let i = 0; i < question.answer.length; i++) {
      const ch = question.answer[i];
      if (ch === ' ') {
        items.push({ kind: 'space', key: `sp-${i}` });
      } else {
        items.push({
          kind: 'char',
          key: `ch-${i}`,
          letterIndex: letterIdx,
          targetChar: ch,
        });
        letterIdx++;
      }
    }
    return items;
  }, [question.answer]);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-xs font-semibold">
            {TOPIC_LABELS_VI[question.topic] ?? question.topic}
          </span>
          <span className="text-xs text-slate-400 dark:text-slate-500">
            {question.source_page > 0 ? `Trang ${question.source_page}` : 'Từ vựng cập nhật'}
            {!question.verified && ' • Chờ duyệt'}
          </span>
        </div>

        {onToggleBookmark && (
          <button
            type="button"
            onClick={() => onToggleBookmark(question.id)}
            title={isBookmarked ? 'Bỏ khỏi Sổ từ khó' : 'Lưu vào Sổ từ khó'}
            className={`p-2 rounded-xl transition ${
              isBookmarked
                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
                : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Star className={`w-5 h-5 ${isBookmarked ? 'fill-amber-400' : ''}`} />
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        <p className="text-xs uppercase tracking-wider font-semibold text-slate-400 dark:text-slate-500">
          Đoán từ theo định nghĩa ({question.length} ký tự)
        </p>
        <p className="text-xl font-semibold leading-relaxed text-slate-900 dark:text-white">
          “{question.prompt}”
        </p>

        {hasPromptHint && (
          <div className="pt-0.5 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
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
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/75 border border-slate-200/80 dark:border-slate-700/80 px-3.5 py-2.5 space-y-1.5 text-sm">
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

      <div
        onClick={() => inputRef.current?.focus()}
        className="flex flex-wrap justify-center items-center gap-1.5 sm:gap-2 py-2 cursor-text"
      >
        {slots.map((slot) => {
          if (slot.kind === 'space') {
            return <div key={slot.key} className="w-3 sm:w-4" />;
          }
          const { letterIndex, targetChar } = slot;
          const typedChar = compactTyped[letterIndex];
          const hintChar =
            letterIndex < question.hint.length + extraRevealed
              ? targetChar
              : undefined;
          const displayChar = typedChar ?? hintChar ?? '';
          const isGhostHint = !typedChar && Boolean(hintChar);
          const isWrongSlot =
            gradeResult &&
            (!typedChar ||
              normalizeCompactWord(typedChar) !== normalizeCompactWord(targetChar));

          return (
            <div
              key={slot.key}
              className={`w-8 h-10 sm:w-10 sm:h-12 rounded-xl border-b-4 flex items-center justify-center text-base sm:text-xl font-bold uppercase transition ${
                gradeResult
                  ? isWrongSlot
                    ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-500 text-amber-700 dark:text-amber-300'
                    : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                  : typedChar
                  ? 'bg-teal-50/70 dark:bg-teal-950/40 border-teal-600 text-slate-900 dark:text-white'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-400'
              }`}
            >
              <span className={isGhostHint ? 'opacity-45' : ''}>
                {displayChar || '_'}
              </span>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {!gradeResult && (
          <div className="space-y-2.5">
            <input
              ref={inputRef}
              type="text"
              inputMode="text"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              disabled={disabled}
              value={input}
              maxLength={question.answer.length + 4}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                question.hint
                  ? `Gõ đáp án bắt đầu bằng "${question.hint}..."`
                  : `Gõ từ tiếng Anh (${question.length} ký tự)...`
              }
              className="w-full px-4 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-lg font-medium tracking-wide text-center focus:outline-none focus:ring-2 focus:ring-teal-600"
            />

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleRevealLetter}
                disabled={extraRevealed >= Math.max(1, compactAnswer.length - 2)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Gợi ý thêm chữ</span>
              </button>

              <span className="text-xs text-slate-500 dark:text-slate-400">
                Đã gõ: <strong>{compactTyped.length}</strong>/{question.length}
              </span>
            </div>

            <button
              type="submit"
              disabled={!input.trim()}
              className="w-full py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 active:scale-[0.99] text-white font-semibold text-base shadow-sm disabled:opacity-40 transition"
            >
              Kiểm tra đáp án
            </button>
          </div>
        )}

        {gradeResult && (
          <div className="space-y-4 pt-1">
            <div
              className={`p-4 rounded-2xl border space-y-2 ${
                gradeResult.isCorrect && !gradeResult.isMinorTypo
                  ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70'
                  : gradeResult.isMinorTypo
                  ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70'
                  : 'bg-rose-50/90 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/70'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {gradeResult.isCorrect && !gradeResult.isMinorTypo ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : gradeResult.isMinorTypo ? (
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                  <span
                    className={`font-bold text-base ${
                      gradeResult.isCorrect && !gradeResult.isMinorTypo
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : gradeResult.isMinorTypo
                        ? 'text-amber-800 dark:text-amber-300'
                        : 'text-rose-800 dark:text-rose-300'
                    }`}
                  >
                    {gradeResult.feedbackVi}
                  </span>
                </div>

                <SpeakButton text={question.answer} label="Nghe" size="sm" />
              </div>

              {gradeResult.warningMessage && (
                <p className="text-sm text-amber-800 dark:text-amber-200 bg-amber-100/70 dark:bg-amber-900/40 rounded-xl px-3 py-2">
                  {gradeResult.warningMessage}
                </p>
              )}

              <div className="pt-1 space-y-2 text-sm">
                <p className="text-lg font-bold text-slate-900 dark:text-white flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span>{question.answer}</span>
                  {question.answer_pronunciation_vi && (
                    <span className="font-mono text-sm font-semibold text-amber-700 dark:text-amber-300">
                      {question.answer_pronunciation_vi}
                    </span>
                  )}
                  <span className="font-normal text-base text-teal-700 dark:text-teal-300">
                    — {question.meaning_vi}
                  </span>
                </p>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-slate-700 dark:text-slate-200 italic">
                    <span>“{question.example}”</span>
                    <SpeakButton text={question.example} size="sm" />
                  </div>

                  {hasExampleHint && (
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => setShowExampleHint((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-teal-700 dark:text-teal-300 bg-white/75 hover:bg-white dark:bg-slate-900/65 dark:hover:bg-slate-900 border border-teal-200/70 dark:border-teal-800/70 transition"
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
                        <div className="rounded-xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-700/80 px-3 py-2 space-y-1 text-sm not-italic">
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

                <p className="text-slate-600 dark:text-slate-400 pt-1 flex items-start gap-1.5">
                  <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                  <span>{question.explanation_vi}</span>
                </p>
              </div>
            </div>

            {onNext && (
              <button
                type="submit"
                autoFocus
                className="w-full py-3.5 rounded-xl bg-slate-900 dark:bg-teal-600 hover:opacity-95 text-white font-semibold text-base flex items-center justify-center gap-2 shadow-sm transition"
              >
                <span>Câu tiếp theo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </form>
    </div>
  );
};

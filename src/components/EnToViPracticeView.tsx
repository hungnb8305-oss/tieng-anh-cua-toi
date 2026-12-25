import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Keyboard,
  Layers,
  ListChecks,
  RotateCw,
  XCircle,
} from 'lucide-react';
import { CustomVocabItem, WordProgress } from '../types';
import {
  buildEnToViMcqOptions,
  EnToViGradeResult,
  EnToViMcqOption,
  gradeEnToViTranslation,
  splitBilingualExample,
} from '../lib/customVocab';
import { calculateNextSM2, SM2Quality } from '../lib/sm2';
import { SpeakButton } from './SpeakButton';

export type EnToViSubMode = 'typing' | 'mcq' | 'flip';

interface EnToViPracticeViewProps {
  item: CustomVocabItem;
  allItems: CustomVocabItem[];
  progress?: WordProgress;
  subMode: EnToViSubMode;
  onChangeSubMode: (mode: EnToViSubMode) => void;
  onCompleteReview: (quality: SM2Quality) => void;
  onNext: (lastQuality: SM2Quality) => void;
}

export const EnToViPracticeView: React.FC<EnToViPracticeViewProps> = ({
  item,
  allItems,
  progress,
  subMode,
  onChangeSubMode,
  onCompleteReview,
  onNext,
}) => {
  const [typedVi, setTypedVi] = useState('');
  const [gradeResult, setGradeResult] = useState<EnToViGradeResult | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [lastQuality, setLastQuality] = useState<SM2Quality>(5);

  const inputRef = useRef<HTMLInputElement>(null);

  const exampleParts = useMemo(
    () => splitBilingualExample(item.example),
    [item.example]
  );

  const mcqOptions = useMemo<EnToViMcqOption[]>(
    () => buildEnToViMcqOptions(item, allItems, 4),
    [item, allItems]
  );

  useEffect(() => {
    setTypedVi('');
    setGradeResult(null);
    setSelectedOptionId(null);
    setFlipped(false);
    setShowHint(false);
    setLastQuality(5);
    if (subMode === 'typing') {
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
    }
  }, [item.id, subMode]);

  const handleTypingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (gradeResult) {
      onNext(lastQuality);
      return;
    }
    if (!typedVi.trim()) return;

    const res = gradeEnToViTranslation(typedVi, item.meaning_vi);
    setGradeResult(res);
    setLastQuality(res.sm2Quality);
    onCompleteReview(res.sm2Quality);
  };

  const handleSelectMcq = (option: EnToViMcqOption) => {
    if (selectedOptionId !== null) return;
    setSelectedOptionId(option.id);
    const q: SM2Quality = option.isCorrect ? 5 : 1;
    setLastQuality(q);
    onCompleteReview(q);
  };

  const previewHard = useMemo(
    () => calculateNextSM2(progress, 3).intervalDays,
    [progress]
  );
  const previewGood = useMemo(
    () => calculateNextSM2(progress, 5).intervalDays,
    [progress]
  );

  const hasHintContent = Boolean(item.pronunciationHint || exampleParts.english);

  return (
    <div className="space-y-3.5">
      {/* Thanh chọn 3 kiểu dịch Anh -> Việt */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => onChangeSubMode('typing')}
          className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            subMode === 'typing'
              ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-teal-300 shadow-2xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Keyboard className="w-3.5 h-3.5" />
          <span>Gõ nghĩa TV</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeSubMode('mcq')}
          className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            subMode === 'mcq'
              ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-teal-300 shadow-2xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <ListChecks className="w-3.5 h-3.5" />
          <span>Chọn 4 nghĩa</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeSubMode('flip')}
          className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            subMode === 'flip'
              ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-teal-300 shadow-2xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Lật Anh → Việt</span>
        </button>
      </div>

      {/* Thẻ chính hiển thị từ Tiếng Anh */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
              {item.category}
            </span>
            {item.orderIndex !== undefined && (
              <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                #{item.orderIndex}
              </span>
            )}
            {item.pos && (
              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium">
                {item.pos}
              </span>
            )}
          </div>

          <SpeakButton text={item.word} label="Nghe từ" size="sm" />
        </div>

        {/* Từ tiếng Anh cần dịch sang tiếng Việt */}
        <div className="py-2 text-center space-y-3">
          <p className="text-xs uppercase tracking-wider font-semibold text-slate-400 dark:text-slate-500">
            Nhìn từ tiếng Anh → Dịch sang tiếng Việt
          </p>
          <h3 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {item.word}
          </h3>

          {/* Gợi ý cách đọc & câu ngữ cảnh tiếng Anh (ẩn phần dịch TV trước khi trả lời) */}
          {hasHintContent && (
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => setShowHint((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-50/90 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 border border-teal-200/70 dark:border-teal-800/70 transition"
              >
                {showHint ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Ẩn gợi ý</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Hiện cách đọc &amp; câu ngữ cảnh</span>
                  </>
                )}
              </button>

              {showHint && (
                <div className="max-w-md mx-auto rounded-xl bg-slate-50 dark:bg-slate-800/75 border border-slate-200/80 dark:border-slate-700/80 px-3.5 py-2.5 space-y-1.5 text-sm text-left">
                  {item.pronunciationHint && (
                    <p className="text-amber-700 dark:text-amber-300 font-semibold">
                      <span className="text-xs uppercase tracking-wide text-slate-400 dark:text-slate-500 mr-1.5">
                        Cách đọc:
                      </span>
                      {item.pronunciationHint}
                    </p>
                  )}
                  {exampleParts.english && (
                    <div className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-200 italic">
                      <span>“{exampleParts.english}”</span>
                      <SpeakButton text={exampleParts.english} size="sm" />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ==================== KIỂU 1: GÕ NGHĨA TIẾNG VIỆT ==================== */}
        {subMode === 'typing' && (
          <form onSubmit={handleTypingSubmit} className="space-y-3">
            {!gradeResult ? (
              <div className="space-y-2.5">
                <input
                  ref={inputRef}
                  type="text"
                  value={typedVi}
                  onChange={(e) => setTypedVi(e.target.value)}
                  placeholder="Nhập nghĩa tiếng Việt của từ này..."
                  className="w-full px-4 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-base sm:text-lg font-medium text-center focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
                <button
                  type="submit"
                  disabled={!typedVi.trim()}
                  className="w-full py-3.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-semibold text-base shadow-xs disabled:opacity-40 transition"
                >
                  Kiểm tra nghĩa tiếng Việt
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div
                  className={`p-4 rounded-2xl border space-y-2 ${
                    gradeResult.isCorrect && !gradeResult.isAccentWarning
                      ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70'
                      : gradeResult.isAccentWarning
                      ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70'
                      : 'bg-rose-50/90 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/70'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {gradeResult.isCorrect && !gradeResult.isAccentWarning ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : gradeResult.isAccentWarning ? (
                      <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                    <span
                      className={`font-bold text-base ${
                        gradeResult.isCorrect && !gradeResult.isAccentWarning
                          ? 'text-emerald-800 dark:text-emerald-300'
                          : gradeResult.isAccentWarning
                          ? 'text-amber-800 dark:text-amber-300'
                          : 'text-rose-800 dark:text-rose-300'
                      }`}
                    >
                      {gradeResult.feedbackVi}
                    </span>
                  </div>

                  {!gradeResult.isCorrect && (
                    <p className="text-xs text-rose-700 dark:text-rose-300">
                      Bạn đã gõ: <strong>“{typedVi.trim()}”</strong>
                    </p>
                  )}

                  <div className="pt-1 space-y-1.5 text-sm">
                    <p className="text-lg font-extrabold text-slate-900 dark:text-white flex flex-wrap items-baseline gap-x-2">
                      <span>{item.word}</span>
                      {item.pronunciationHint && (
                        <span className="font-mono text-sm font-semibold text-amber-700 dark:text-amber-300">
                          {item.pronunciationHint}
                        </span>
                      )}
                      <span className="text-indigo-700 dark:text-teal-300">
                        → {item.meaning_vi}
                      </span>
                    </p>

                    {exampleParts.english && (
                      <div className="rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/70 px-3 py-2 space-y-1">
                        <div className="flex items-center justify-between gap-2 italic text-slate-800 dark:text-slate-200">
                          <span>“{exampleParts.english}”</span>
                          <SpeakButton text={exampleParts.english} size="sm" />
                        </div>
                        {exampleParts.vi && (
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            Dịch câu: {exampleParts.vi}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  autoFocus
                  className="w-full py-3.5 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:opacity-95 text-white font-semibold text-base flex items-center justify-center gap-2 transition"
                >
                  <span>Từ tiếp theo</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </form>
        )}

        {/* ==================== KIỂU 2: TRẮC NGHIỆM 4 NGHĨA TIẾNG VIỆT ==================== */}
        {subMode === 'mcq' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5">
              {mcqOptions.map((opt, idx) => {
                const isSelected = selectedOptionId === opt.id;
                const answered = selectedOptionId !== null;
                const letter = String.fromCharCode(65 + idx);

                let btnStyle =
                  'bg-slate-50 hover:bg-indigo-50/60 dark:bg-slate-800/80 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100';
                if (answered) {
                  if (opt.isCorrect) {
                    btnStyle =
                      'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-bold';
                  } else if (isSelected) {
                    btnStyle =
                      'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-900 dark:text-rose-200';
                  } else {
                    btnStyle =
                      'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={answered}
                    onClick={() => handleSelectMcq(opt)}
                    className={`w-full p-3.5 rounded-xl border text-left flex items-center gap-3 transition ${btnStyle}`}
                  >
                    <span className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-extrabold flex items-center justify-center shrink-0">
                      {letter}
                    </span>
                    <span className="text-sm sm:text-base flex-1">{opt.meaning_vi}</span>
                    {answered && opt.isCorrect && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    {answered && isSelected && !opt.isCorrect && (
                      <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOptionId !== null && (
              <div className="space-y-3 pt-1">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5 space-y-1.5 text-sm">
                  <p className="font-bold text-slate-900 dark:text-white">
                    {item.word}{' '}
                    {item.pronunciationHint && (
                      <span className="font-mono text-amber-700 dark:text-amber-300">
                        {item.pronunciationHint}
                      </span>
                    )}{' '}
                    — <span className="text-indigo-700 dark:text-teal-300">{item.meaning_vi}</span>
                  </p>
                  {exampleParts.english && (
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between gap-2 italic text-slate-700 dark:text-slate-200">
                        <span>“{exampleParts.english}”</span>
                        <SpeakButton text={exampleParts.english} size="sm" />
                      </div>
                      {exampleParts.vi && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {exampleParts.vi}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onNext(lastQuality)}
                  className="w-full py-3.5 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:opacity-95 text-white font-semibold text-base flex items-center justify-center gap-2 transition"
                >
                  <span>Từ tiếp theo</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== KIỂU 3: LẬT THẺ ANH -> VIỆT ==================== */}
        {subMode === 'flip' && (
          <div className="space-y-4">
            {!flipped ? (
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="w-full py-3.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-semibold text-base inline-flex items-center justify-center gap-2 shadow-xs transition"
              >
                <RotateCw className="w-4 h-4" />
                <span>Lật xem nghĩa tiếng Việt</span>
              </button>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200/80 dark:border-indigo-800/70 p-4 text-center space-y-2">
                  {item.pronunciationHint && (
                    <p className="font-mono text-sm font-semibold text-amber-700 dark:text-amber-300">
                      {item.pronunciationHint}
                    </p>
                  )}
                  <p className="text-2xl font-extrabold text-indigo-800 dark:text-teal-300">
                    {item.meaning_vi}
                  </p>
                  {exampleParts.english && (
                    <div className="pt-2 border-t border-indigo-200/60 dark:border-indigo-800/60 text-sm space-y-1">
                      <div className="flex items-center justify-center gap-2 italic text-slate-800 dark:text-slate-200">
                        <span>“{exampleParts.english}”</span>
                        <SpeakButton text={exampleParts.english} size="sm" />
                      </div>
                      {exampleParts.vi && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {exampleParts.vi}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs text-center text-slate-500 dark:text-slate-400">
                    Bạn dịch được từ tiếng Anh này ở mức nào?
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onCompleteReview(1);
                        onNext(1);
                      }}
                      className="py-3 px-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 flex flex-col items-center gap-0.5 transition"
                    >
                      <span className="font-bold text-sm">Chưa dịch được</span>
                      <span className="text-[11px] opacity-80">Ôn lại ngay</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onCompleteReview(3);
                        onNext(3);
                      }}
                      className="py-3 px-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300 flex flex-col items-center gap-0.5 transition"
                    >
                      <span className="font-bold text-sm">Hơi ngập ngừng</span>
                      <span className="text-[11px] opacity-80">{previewHard} ngày</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onCompleteReview(5);
                        onNext(5);
                      }}
                      className="py-3 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 flex flex-col items-center gap-0.5 transition"
                    >
                      <span className="font-bold text-sm">Dịch chuẩn ngay</span>
                      <span className="text-[11px] opacity-80">{previewGood} ngày</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

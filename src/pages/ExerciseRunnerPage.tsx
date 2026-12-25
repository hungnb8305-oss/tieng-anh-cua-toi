import React, { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  FileText,
  Mail,
  Megaphone,
  RotateCcw,
  Signpost,
} from 'lucide-react';
import { getExerciseSetById, getPartCatalogByKey } from '../data/exercises';
import { useStudy } from '../context/StudyContext';
import {
  MatchingQuestion,
  McqQuestion,
  QuestionAttemptResult,
  QuestionOption,
  SourceDocumentCard,
} from '../types';
import { QuestionRenderer } from '../components/questions/QuestionRenderer';
import { AudioTrackPlayer } from '../components/AudioTrackPlayer';

export const ExerciseRunnerPage: React.FC = () => {
  const { partKey, setId } = useParams<{ partKey: string; setId: string }>();
  const { exerciseProgressMap, saveExerciseAttempt, resetExerciseSet } = useStudy();

  const catalog = getPartCatalogByKey(partKey);
  const exerciseSet = getExerciseSetById(setId);
  const [passageCollapsed, setPassageCollapsed] = useState(false);
  const [noticesCollapsed, setNoticesCollapsed] = useState(false);

  const savedSetProgress = exerciseSet
    ? exerciseProgressMap[exerciseSet.id]
    : undefined;
  const answersMap = useMemo(
    () => savedSetProgress?.answers ?? {},
    [savedSetProgress]
  );

  // Danh sách các chữ cái A..H đã được người học chọn trong cùng 1 đề Matching (Part 1 & Part 3b)
  const usedOptionIds = useMemo(() => {
    if (!exerciseSet) return [];
    const isMatchingSet = exerciseSet.questions.some(
      (q) =>
        q.type === 'matching' ||
        q.type === 'dialogue_match' ||
        q.type === 'listening_matching'
    );
    if (!isMatchingSet) return [];
    return Object.values(answersMap).map((a) => a.userAnswer);
  }, [exerciseSet, answersMap]);

  // Tra cứu nội dung đầy đủ của lựa chọn A..H cho kịch bản hội thoại Part 3b
  const dialogueOptionsMap = useMemo(() => {
    const map = new Map<string, string>();
    const firstQ = exerciseSet?.questions[0];
    if (firstQ && firstQ.type === 'dialogue_match' && firstQ.options) {
      for (const opt of firstQ.options) {
        map.set(opt.id, opt.text);
      }
    }
    return map;
  }, [exerciseSet]);

  // Ánh xạ số thứ tự câu -> trạng thái điền trực tiếp vào đoạn văn / hội thoại
  const questionByNum = useMemo(() => {
    const map = new Map<string, ExerciseRunnerBlankInfo>();
    if (!exerciseSet) return map;
    for (const q of exerciseSet.questions) {
      if (!q.numberLabel) continue;
      const attempt = answersMap[q.id];
      let filledText: string | undefined;
      if (attempt) {
        if (q.type === 'open_cloze' || q.type === 'form_fill') {
          filledText = attempt.userAnswer;
        } else if (q.type === 'dialogue_match') {
          const chosenOpt = (q as MatchingQuestion).options.find(
            (o) => o.id === attempt.userAnswer
          );
          filledText = chosenOpt
            ? `[${chosenOpt.id}] ${chosenOpt.text}`
            : attempt.userAnswer;
        } else if (q.options) {
          const chosenOpt = (q as McqQuestion).options.find(
            (o) => o.id === attempt.userAnswer
          );
          filledText = chosenOpt?.text ?? attempt.userAnswer;
        }
      }
      map.set(q.numberLabel, {
        numberLabel: q.numberLabel,
        isAnswered: Boolean(attempt),
        isCorrect: attempt?.isCorrect ?? false,
        filledText,
      });
    }
    return map;
  }, [exerciseSet, answersMap]);

  if (!catalog || !exerciseSet || !partKey) {
    return <Navigate to="/practice" replace />;
  }

  const totalQuestions = exerciseSet.questions.length;
  const answeredCount = Object.keys(answersMap).length;
  const correctCount = Object.values(answersMap).filter((a) => a.isCorrect).length;
  const isAllDone = answeredCount >= totalQuestions;
  const isFormFillSet = Boolean(exerciseSet.formMeta);

  const currentSetIdx = catalog.sets.findIndex((s) => s.id === exerciseSet.id);
  const nextSet =
    currentSetIdx >= 0 && currentSetIdx + 1 < catalog.sets.length
      ? catalog.sets[currentSetIdx + 1]
      : undefined;

  const handleAnswer = async (result: QuestionAttemptResult) => {
    await saveExerciseAttempt(exerciseSet, partKey, result);
  };

  const handleReset = async () => {
    await resetExerciseSet(exerciseSet.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      {/* Thanh điều hướng trên cùng */}
      <div className="flex items-center justify-between gap-2">
        <Link
          to={`/practice/${catalog.key}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Danh sách đề</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 text-xs font-bold">
            Đúng {correctCount}/{totalQuestions} ({answeredCount} đã làm)
          </span>

          {answeredCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              title="Xóa đáp án để làm lại đề này"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-200/80 hover:bg-slate-300/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Làm lại</span>
            </button>
          )}
        </div>
      </div>

      {/* Tiêu đề & Hướng dẫn */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            {catalog.badge}
          </span>
          <span>Trang {exerciseSet.source_page} PDF • Chờ duyệt</span>
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
          {exerciseSet.title}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          {exerciseSet.instruction_vi}
        </p>

        {exerciseSet.example && (
          <div className="mt-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60 text-xs sm:text-sm space-y-1">
            <span className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider">
              Câu mẫu (Example 0)
            </span>
            <p className="text-slate-700 dark:text-slate-200">{exerciseSet.example.prompt}</p>
            <p className="font-bold text-teal-700 dark:text-teal-300">
              → Đáp án mẫu: {exerciseSet.example.answerText}
            </p>
          </div>
        )}

        {exerciseSet.imageRequirementNote && (
          <div className="mt-2 p-3 rounded-xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-900/60 text-xs text-sky-900 dark:text-sky-200 leading-relaxed">
            <strong>Ghi chú hình ảnh:</strong> {exerciseSet.imageRequirementNote}
          </div>
        )}
      </div>

      {/* Trình phát Audio gắn theo Track cho các phần Listening */}
      {exerciseSet.audioTrack && <AudioTrackPlayer track={exerciseSet.audioTrack} />}

      {/* Bảng Biển báo A–H cho Reading Part 1 */}
      {exerciseSet.sharedNotices && (
        <NoticeBoardSection
          notices={exerciseSet.sharedNotices}
          usedOptionIds={usedOptionIds}
          isListening={Boolean(exerciseSet.audioTrack)}
          collapsed={noticesCollapsed}
          onToggle={() => setNoticesCollapsed((c) => !c)}
        />
      )}

      {/* Các thẻ Tài liệu nguồn (Quảng cáo + Thư/Email/Ghi chú) cho bài Điền Form 51–55 */}
      {exerciseSet.sourceDocs && exerciseSet.sourceDocs.length > 0 && (
        <div className="space-y-3">
          {exerciseSet.sourceDocs.map((doc, idx) => (
            <SourceDocCardView key={idx} doc={doc} index={idx + 1} />
          ))}
        </div>
      )}

      {/* Bài đọc / Kịch bản hội thoại / Email chung (Part 3b, Part 4, Part 5, Part 7 Open Cloze) */}
      {exerciseSet.passage && (
        <div className="bg-amber-50/50 dark:bg-slate-900 rounded-2xl border border-amber-200/80 dark:border-slate-700 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              {exerciseSet.part === 7 ? (
                <Mail className="w-4 h-4 text-teal-600" />
              ) : (
                <BookOpen className="w-4 h-4 text-teal-600" />
              )}
              <span>
                {exerciseSet.passage.title ??
                  (exerciseSet.part === 7 ? 'Nội dung Thư / Email' : 'Bài đọc')}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setPassageCollapsed((c) => !c)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400"
            >
              <span>{passageCollapsed ? 'Mở nội dung' : 'Thu gọn'}</span>
              {passageCollapsed ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronUp className="w-4 h-4" />
              )}
            </button>
          </div>

          {!passageCollapsed && (
            <div className="space-y-3">
              {exerciseSet.passage.headerMeta && (
                <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs space-y-0.5">
                  {exerciseSet.passage.headerMeta.from && (
                    <p>
                      <strong className="text-slate-500">From:</strong>{' '}
                      <span className="font-semibold">
                        {exerciseSet.passage.headerMeta.from}
                      </span>
                    </p>
                  )}
                  {exerciseSet.passage.headerMeta.to && (
                    <p>
                      <strong className="text-slate-500">To:</strong>{' '}
                      <span className="font-semibold">
                        {exerciseSet.passage.headerMeta.to}
                      </span>
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2.5 text-base leading-relaxed text-slate-800 dark:text-slate-100">
                {exerciseSet.passage.paragraphs.map((para, idx) => (
                  <p key={idx} className="whitespace-pre-line">
                    {renderParagraphWithInteractiveBlanks(
                      para,
                      questionByNum,
                      dialogueOptionsMap
                    )}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Danh sách câu hỏi: Nếu là Điền Form 51–55 thì bọc trong khung Biểu mẫu thống nhất */}
      {isFormFillSet && exerciseSet.formMeta ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-300 dark:border-slate-700 overflow-hidden shadow-xs">
          <div className="bg-slate-100 dark:bg-slate-800/90 px-4 py-3.5 border-b border-slate-300 dark:border-slate-700 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0" />
            <h3 className="font-extrabold text-sm sm:text-base tracking-wide text-slate-900 dark:text-white uppercase">
              {exerciseSet.formMeta.formTitle}
            </h3>
          </div>

          {exerciseSet.formMeta.prefilledRows &&
            exerciseSet.formMeta.prefilledRows.length > 0 && (
              <div className="bg-slate-50/80 dark:bg-slate-900/60 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 space-y-1">
                {exerciseSet.formMeta.prefilledRows.map((row, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs sm:text-sm"
                  >
                    <span className="text-slate-500 dark:text-slate-400 font-medium">
                      {row.label}
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-100 italic">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            )}

          <div>
            {exerciseSet.questions.map((q) => (
              <QuestionRenderer
                key={q.id}
                question={q}
                savedAttempt={answersMap[q.id]}
                onAnswer={handleAnswer}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {exerciseSet.questions.map((q) => (
            <QuestionRenderer
              key={q.id}
              question={q}
              savedAttempt={answersMap[q.id]}
              usedOptionIds={usedOptionIds}
              onAnswer={handleAnswer}
            />
          ))}
        </div>
      )}

      {/* Thẻ tổng kết cuối bài */}
      {isAllDone && (
        <div className="bg-gradient-to-br from-teal-700 to-teal-900 text-white rounded-2xl p-5 space-y-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <p className="text-xs text-teal-200 uppercase font-bold tracking-wider">
                Đã lưu kết quả bài làm
              </p>
              <h3 className="text-xl font-extrabold">
                Bạn đạt {correctCount}/{totalQuestions} câu đúng (
                {Math.round((correctCount / totalQuestions) * 100)}%)
              </h3>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleReset}
              className="flex-1 py-3 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Làm lại đề này</span>
            </button>

            {nextSet ? (
              <Link
                to={`/practice/${catalog.key}/${nextSet.id}`}
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="flex-1 py-3 px-4 rounded-xl bg-white text-teal-900 font-bold text-sm inline-flex items-center justify-center gap-2 shadow-xs transition"
              >
                <span>Sang đề tiếp theo</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                to={`/practice/${catalog.key}`}
                className="flex-1 py-3 px-4 rounded-xl bg-white text-teal-900 font-bold text-sm inline-flex items-center justify-center gap-2 shadow-xs transition"
              >
                <span>Hoàn tất danh sách đề</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const NoticeBoardSection: React.FC<{
  notices: QuestionOption[];
  usedOptionIds: string[];
  isListening?: boolean;
  collapsed: boolean;
  onToggle: () => void;
}> = ({ notices, usedOptionIds, isListening = false, collapsed, onToggle }) => {
  return (
    <div className="bg-slate-100/90 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Signpost className="w-4 h-4 text-teal-600" />
          <span>
            {isListening
              ? `Danh sách lựa chọn nối (A–${notices[notices.length - 1]?.id})`
              : `Bảng Biển báo / Thông báo (A–${notices[notices.length - 1]?.id})`}
          </span>
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400"
        >
          <span>{collapsed ? 'Mở biển báo' : 'Thu gọn'}</span>
          {collapsed ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronUp className="w-4 h-4" />
          )}
        </button>
      </div>

      {!collapsed && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {notices.map((n) => {
            const isUsed = usedOptionIds.includes(n.id);
            return (
              <div
                key={n.id}
                className={`p-3 rounded-xl border-2 flex items-start gap-2.5 transition ${
                  isUsed
                    ? 'bg-white/60 dark:bg-slate-900/50 border-dashed border-slate-300 dark:border-slate-700 opacity-65'
                    : 'bg-amber-50/70 dark:bg-slate-800/90 border-amber-300/80 dark:border-slate-700 shadow-2xs'
                }`}
              >
                <span className="w-6 h-6 rounded-lg bg-slate-900 dark:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  {n.id}
                </span>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-pre-line leading-snug">
                  {n.text}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const SourceDocCardView: React.FC<{ doc: SourceDocumentCard; index: number }> = ({
  doc,
  index,
}) => {
  const Icon =
    doc.kind === 'email' || doc.kind === 'letter'
      ? Mail
      : doc.kind === 'schedule'
      ? Calendar
      : doc.kind === 'notice'
      ? Megaphone
      : FileText;

  const badgeLabel =
    doc.kind === 'notice'
      ? `Tài liệu ${index} • Quảng cáo / Thông báo`
      : doc.kind === 'schedule'
      ? `Tài liệu ${index} • Lịch trình / Bảng giá`
      : doc.kind === 'email'
      ? `Tài liệu ${index} • Email`
      : doc.kind === 'letter'
      ? `Tài liệu ${index} • Thư`
      : `Tài liệu ${index} • Ghi chú`;

  return (
    <div
      className={`rounded-2xl border p-4 space-y-2.5 ${
        doc.kind === 'notice' || doc.kind === 'schedule'
          ? 'bg-amber-50/60 dark:bg-slate-900 border-amber-200 dark:border-slate-700'
          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          <Icon className="w-3.5 h-3.5" />
          <span>{badgeLabel}</span>
        </span>
        {doc.date && (
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {doc.date}
          </span>
        )}
      </div>

      {doc.title && (
        <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
          {doc.title}
        </h4>
      )}

      {(doc.from || doc.to) && (
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 text-xs space-y-0.5">
          {doc.from && (
            <p>
              <strong className="text-slate-500">From:</strong>{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {doc.from}
              </span>
            </p>
          )}
          {doc.to && (
            <p>
              <strong className="text-slate-500">To:</strong>{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {doc.to}
              </span>
            </p>
          )}
        </div>
      )}

      <div className="space-y-1.5 text-sm sm:text-base text-slate-800 dark:text-slate-100 leading-relaxed">
        {doc.lines.map((line, i) => (
          <p key={i} className="whitespace-pre-line">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
};

interface ExerciseRunnerBlankInfo {
  numberLabel: string;
  isAnswered: boolean;
  isCorrect: boolean;
  filledText?: string;
}

function renderParagraphWithInteractiveBlanks(
  text: string,
  questionByNum: Map<string, ExerciseRunnerBlankInfo>,
  dialogueOptionsMap: Map<string, string>
): React.ReactNode {
  const tokenRegex = /(\(0\)\s*\[[^\]]+\]|\(\d+\)\s*\.{4,})/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, i) => {
    const exampleMatch = part.match(/^\(0\)\s*\[([^\]]+)\]$/);
    if (exampleMatch) {
      const code = exampleMatch[1];
      const expandedText = dialogueOptionsMap.get(code);
      return (
        <span
          key={i}
          className="inline-flex items-center gap-1 mx-0.5 px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-bold"
        >
          <span className="text-[11px] opacity-70">(0)</span>
          <span>{expandedText ? `[${code}] ${expandedText}` : code}</span>
        </span>
      );
    }

    const blankMatch = part.match(/^\((\d+)\)\s*\.{4,}$/);
    if (blankMatch) {
      const num = blankMatch[1];
      const info = questionByNum.get(num);

      const handleJump = () => {
        const el = document.getElementById(`q-${num}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };

      if (info?.isAnswered) {
        return (
          <button
            key={i}
            type="button"
            onClick={handleJump}
            className={`inline-flex items-center gap-1 mx-0.5 px-2 py-0.5 rounded-md text-sm font-bold text-left transition ${
              info.isCorrect
                ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                : 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-700'
            }`}
          >
            <span className="text-[11px] opacity-75 shrink-0">({num})</span>
            <span>{info.filledText}</span>
          </button>
        );
      }

      return (
        <button
          key={i}
          type="button"
          onClick={handleJump}
          className="inline-flex items-center gap-1 mx-0.5 px-2 py-0.5 rounded-md bg-teal-100/80 hover:bg-teal-200/80 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300 border border-teal-300/70 dark:border-teal-700 text-xs font-bold transition"
        >
          <span>({num})</span>
          <span>____</span>
        </button>
      );
    }

    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

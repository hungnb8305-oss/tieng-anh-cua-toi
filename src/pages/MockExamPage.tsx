import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Mail,
  Play,
  RotateCcw,
  Send,
  Signpost,
  Timer,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  generateMockExamSections,
  gradeMockExamPaper,
  MOCK_EXAM_PART_OPTIONS,
  MockExamSection,
} from '../lib/mockExam';
import {
  AnyQuestion,
  DefinitionSpellingQuestion,
  FormFillQuestion,
  MatchingQuestion,
  McqQuestion,
  MockExamHistoryEntry,
  QuestionAttemptResult,
} from '../types';
import { AudioTrackPlayer } from '../components/AudioTrackPlayer';
import { QuestionRenderer } from '../components/questions/QuestionRenderer';

function formatTimer(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MockExamPage: React.FC = () => {
  const { vocabList, stats, recordMockExamResult } = useStudy();

  const [selectedKeys, setSelectedKeys] = useState<string[]>([
    'p1',
    'p2',
    'p3a',
    'p6',
    'p7_form',
  ]);
  const [durationMinutes, setDurationMinutes] = useState<number>(25);

  const [phase, setPhase] = useState<'setup' | 'running' | 'finished'>('setup');
  const [sections, setSections] = useState<MockExamSection[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  const [examSummary, setExamSummary] = useState<MockExamHistoryEntry | null>(
    null
  );
  const [gradedMap, setGradedMap] = useState<
    Record<string, QuestionAttemptResult>
  >({});

  const startTimeRef = useRef<number>(0);

  const togglePart = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const applyPreset = (keys: string[], mins: number) => {
    setSelectedKeys(keys);
    setDurationMinutes(mins);
  };

  const startExam = () => {
    if (selectedKeys.length === 0) return;
    // Sắp xếp các Part theo đúng thứ tự chuẩn của đề thi
    const orderedKeys = MOCK_EXAM_PART_OPTIONS.map((o) => o.key).filter((k) =>
      selectedKeys.includes(k)
    );
    const paper = generateMockExamSections(orderedKeys, vocabList);
    setSections(paper);
    setDrafts({});
    setConfirmSubmit(false);
    setExamSummary(null);
    setGradedMap({});
    const totalSec = durationMinutes * 60;
    setRemainingSeconds(totalSec);
    startTimeRef.current = Date.now();
    setPhase('running');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinishExam = async () => {
    const limitSec = durationMinutes * 60;
    const elapsedSec = Math.min(
      limitSec,
      Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))
    );
    const { summary, gradedMap: graded } = gradeMockExamPaper(
      sections,
      drafts,
      limitSec,
      elapsedSec
    );
    setExamSummary(summary);
    setGradedMap(graded);
    setPhase('finished');
    setConfirmSubmit(false);
    await recordMockExamResult(summary);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Đồng hồ đếm ngược tự động nộp bài khi về 00:00
  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void handleFinishExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const totalExamQuestions = useMemo(
    () => sections.reduce((sum, s) => sum + s.set.questions.length, 0),
    [sections]
  );

  const answeredDraftCount = useMemo(
    () => Object.values(drafts).filter((v) => v.trim().length > 0).length,
    [drafts]
  );

  const handleSetDraft = (questionId: string, val: string) => {
    setDrafts((prev) => ({ ...prev, [questionId]: val }));
  };

  // ==================== MÀN HÌNH 1: CẤU HÌNH ĐỀ THI THỬ ====================
  if (phase === 'setup') {
    const history = stats.mockExamHistory ?? [];
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Link
            to="/practice"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Luyện đề</span>
          </Link>
        </div>

        <div className="bg-gradient-to-br from-teal-700 to-teal-900 text-white rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center gap-2 text-teal-200 text-xs font-bold uppercase tracking-wider">
            <Timer className="w-4 h-4" />
            <span>Chế độ Thi thử bấm giờ</span>
          </div>
          <h2 className="text-xl font-extrabold">
            Tự chọn Part • Bấm giờ • Chấm điểm sau khi nộp
          </h2>
          <p className="text-xs sm:text-sm text-teal-100/90 leading-relaxed">
            Hệ thống rút ngẫu nhiên bộ đề từ các Part bạn chọn. Trong lúc làm bài sẽ{' '}
            <strong>không lộ đáp án</strong> và cho phép đổi câu trả lời thoải mái trước khi nộp.
          </p>

          {/* Các tổ hợp đề gợi ý nhanh */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                applyPreset(
                  ['p1', 'p2', 'p3a', 'p3b', 'p4', 'p5', 'p6', 'p7_cloze', 'p7_form'],
                  60
                )
              }
              className="px-3 py-1.5 rounded-xl bg-white text-teal-900 text-xs font-bold shadow-2xs"
            >
              Đề chuẩn Đọc – Viết (55 câu • 60p)
            </button>
            <button
              type="button"
              onClick={() => applyPreset(['p1', 'p2', 'p3a', 'p6', 'p7_form'], 25)}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold"
            >
              Đề nhanh Từ vựng & Đọc (25 câu • 25p)
            </button>
            <button
              type="button"
              onClick={() => applyPreset(['l1', 'l2', 'l3', 'l4', 'l5'], 30)}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold"
            >
              Đề Nghe P1–P5 (25 câu • 30p)
            </button>
          </div>
        </div>

        {/* Chọn các Part muốn đưa vào bài thi */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              1. Chọn các Part muốn thi ({selectedKeys.length} phần)
            </h3>
            <button
              type="button"
              onClick={() =>
                setSelectedKeys(
                  selectedKeys.length === MOCK_EXAM_PART_OPTIONS.length
                    ? ['p6']
                    : MOCK_EXAM_PART_OPTIONS.map((o) => o.key)
                )
              }
              className="text-xs font-semibold text-teal-700 dark:text-teal-400"
            >
              {selectedKeys.length === MOCK_EXAM_PART_OPTIONS.length
                ? 'Bỏ chọn bớt'
                : 'Chọn tất cả'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {MOCK_EXAM_PART_OPTIONS.map((opt) => {
              const checked = selectedKeys.includes(opt.key);
              return (
                <label
                  key={opt.key}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                    checked
                      ? 'bg-teal-50/80 dark:bg-teal-950/40 border-teal-500 text-slate-900 dark:text-white'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePart(opt.key)}
                      className="w-4 h-4 accent-teal-700 rounded"
                    />
                    <span className="text-sm font-semibold">{opt.label}</span>
                  </div>
                </label>
              );
            })}
          </div>

          {/* Chọn thời gian đếm ngược */}
          <div className="pt-2 space-y-2">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              2. Thời gian làm bài
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {[10, 20, 25, 45, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDurationMinutes(mins)}
                  className={`py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition ${
                    durationMinutes === mins
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {mins} phút
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={selectedKeys.length === 0}
            onClick={startExam}
            className="w-full py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm disabled:opacity-40 transition active:scale-[0.99]"
          >
            <Play className="w-5 h-5" />
            <span>Bắt đầu bấm giờ làm bài</span>
          </button>
        </div>

        {/* Lịch sử các lần thi thử gần đây */}
        {history.length > 0 && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              Lịch sử thi thử gần đây ({history.length})
            </h3>
            <div className="space-y-2">
              {history.slice(0, 5).map((h) => (
                <div
                  key={h.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-2 text-xs sm:text-sm"
                >
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      Đúng {h.correctCount}/{h.totalQuestions} câu ({h.accuracyPercent}%)
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(h.createdAt).toLocaleDateString('vi-VN')} • Làm trong{' '}
                      {formatTimer(h.elapsedSeconds)} • {h.selectedPartKeys.length} Part
                    </p>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== MÀN HÌNH 2: ĐANG LÀM BÀI THI ====================
  if (phase === 'running') {
    const isUrgent = remainingSeconds <= 120;
    return (
      <div className="space-y-5">
        {/* Thanh bấm giờ ghim cố định trên đỉnh */}
        <div className="sticky top-14 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div
              className={`px-3 py-1.5 rounded-xl font-mono font-extrabold text-sm flex items-center gap-1.5 ${
                isUrgent
                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 animate-pulse'
                  : 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{formatTimer(remainingSeconds)}</span>
            </div>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Đã điền <strong>{answeredDraftCount}</strong>/{totalExamQuestions}
            </span>
          </div>

          {!confirmSubmit ? (
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-2xs transition"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Nộp bài</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleFinishExam}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Xác nhận nộp
              </button>
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-semibold"
              >
                Hủy
              </button>
            </div>
          )}
        </div>

        {/* Các phần của đề thi */}
        {sections.map((sec, sIdx) => (
          <section key={sec.set.id} className="space-y-3">
            <div className="bg-slate-900 dark:bg-slate-800 text-white rounded-2xl p-4 space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                Phần {sIdx + 1}/{sections.length} • {sec.partLabel}
              </span>
              <h3 className="font-bold text-base">{sec.set.title}</h3>
              <p className="text-xs text-slate-300">{sec.set.instruction_vi}</p>
            </div>

            {sec.set.audioTrack && <AudioTrackPlayer track={sec.set.audioTrack} />}

            {sec.set.sharedNotices && (
              <div className="bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <p className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5">
                  <Signpost className="w-3.5 h-3.5" />
                  <span>Danh sách phương án A–H</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sec.set.sharedNotices.map((n) => (
                    <div
                      key={n.id}
                      className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm flex items-start gap-2"
                    >
                      <span className="w-5 h-5 rounded bg-teal-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {n.id}
                      </span>
                      <span className="whitespace-pre-line font-medium">{n.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {sec.set.sourceDocs &&
              sec.set.sourceDocs.map((doc, dIdx) => (
                <div
                  key={dIdx}
                  className="bg-amber-50/60 dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-slate-700 p-4 space-y-2 text-sm"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-teal-700 dark:text-teal-400">
                    <FileText className="w-3.5 h-3.5" />
                    <span>{doc.title ?? `Tài liệu ${dIdx + 1}`}</span>
                  </div>
                  {(doc.from || doc.to) && (
                    <p className="text-xs text-slate-500">
                      {doc.from ? `From: ${doc.from}` : ''}{' '}
                      {doc.to ? `• To: ${doc.to}` : ''}
                    </p>
                  )}
                  {doc.lines.map((l, i) => (
                    <p key={i} className="whitespace-pre-line">
                      {l}
                    </p>
                  ))}
                </div>
              ))}

            {sec.set.passage && (
              <div className="bg-amber-50/50 dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-slate-700 p-4 space-y-2.5 text-sm sm:text-base leading-relaxed">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-teal-700 dark:text-teal-400">
                  {sec.set.part === 7 ? (
                    <Mail className="w-3.5 h-3.5" />
                  ) : (
                    <BookOpen className="w-3.5 h-3.5" />
                  )}
                  <span>{sec.set.passage.title ?? 'Văn bản đề bài'}</span>
                </div>
                {sec.set.passage.paragraphs.map((p, idx) => (
                  <p key={idx} className="whitespace-pre-line">
                    {p}
                  </p>
                ))}
              </div>
            )}

            {sec.set.formMeta && (
              <div className="px-4 py-2.5 rounded-xl bg-slate-200/70 dark:bg-slate-800 font-bold text-sm flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-teal-700" />
                <span>{sec.set.formMeta.formTitle}</span>
              </div>
            )}

            <div className="space-y-2.5">
              {sec.set.questions.map((q) => (
                <ExamDraftQuestionCard
                  key={q.id}
                  question={q}
                  draftValue={drafts[q.id] ?? ''}
                  onChange={(val) => handleSetDraft(q.id, val)}
                />
              ))}
            </div>
          </section>
        ))}

        <button
          type="button"
          onClick={handleFinishExam}
          className="w-full py-4 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-sm transition"
        >
          <Send className="w-5 h-5" />
          <span>
            Nộp bài & Xem điểm ({answeredDraftCount}/{totalExamQuestions} câu đã điền)
          </span>
        </button>
      </div>
    );
  }

  // ==================== MÀN HÌNH 3: KẾT QUẢ & XEM LẠI ĐÁP ÁN ====================
  return (
    <div className="space-y-5">
      {examSummary && (
        <div className="bg-gradient-to-br from-teal-700 to-teal-900 text-white rounded-2xl p-5 space-y-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <Award className="w-7 h-7 text-amber-300" />
            </div>
            <div>
              <p className="text-xs text-teal-200 uppercase font-bold tracking-wider">
                Kết quả bài thi thử • Hoàn thành trong{' '}
                {formatTimer(examSummary.elapsedSeconds)}
              </p>
              <h2 className="text-2xl font-extrabold">
                {examSummary.correctCount}/{examSummary.totalQuestions} câu đúng (
                {examSummary.accuracyPercent}%)
              </h2>
            </div>
          </div>

          {/* Bảng điểm từng Part */}
          <div className="space-y-2 bg-black/15 rounded-xl p-3.5">
            {examSummary.partBreakdown.map((b, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-xs sm:text-sm"
              >
                <span className="text-teal-100">{b.partLabel}</span>
                <span className="font-bold">
                  {b.correct}/{b.total}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="py-3 px-4 rounded-xl bg-white text-teal-900 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tạo đề thi mới</span>
            </button>
            <Link
              to="/"
              className="py-3 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm flex items-center justify-center"
            >
              Về trang Tiến độ
            </Link>
          </div>
        </div>
      )}

      {/* Xem chi tiết đáp án đúng & giải thích tiếng Việt từng câu */}
      <div className="space-y-4">
        <h3 className="font-bold text-base text-slate-900 dark:text-white px-1">
          Đáp án chi tiết & Giải thích tiếng Việt
        </h3>
        {sections.map((sec) => (
          <div key={sec.set.id} className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400 px-1">
              {sec.partLabel} — {sec.set.title}
            </p>
            {sec.set.questions.map((q) => (
              <QuestionRenderer
                key={q.id}
                question={q}
                savedAttempt={gradedMap[q.id]}
                disabled
                onAnswer={() => {}}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Thẻ làm bài trong lúc đang bấm giờ thi thử:
 * Cho phép chọn và đổi đáp án tự do, KHÔNG tiết lộ đúng/sai cho đến khi bấm Nộp bài.
 */
const ExamDraftQuestionCard: React.FC<{
  question: AnyQuestion;
  draftValue: string;
  onChange: (val: string) => void;
}> = ({ question, draftValue, onChange }) => {
  if (question.type === 'definition_spelling') {
    const dq = question as DefinitionSpellingQuestion;
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-bold text-slate-700 dark:text-slate-200">
            Câu {dq.numberLabel}
          </span>
          <span>
            Chữ đầu “{dq.hint}” • {dq.length} ký tự
          </span>
        </div>
        <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
          {dq.prompt}
        </p>
        <input
          type="text"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={draftValue}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`${dq.hint} ${Array(Math.max(0, dq.length - dq.hint.length))
            .fill('_')
            .join(' ')}`}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base font-semibold focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
      </div>
    );
  }

  if (
    question.type === 'open_cloze' ||
    question.type === 'form_fill' ||
    question.type === 'listening_gap_fill'
  ) {
    const ff = question as FormFillQuestion;
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center gap-2.5">
        <span className="text-sm font-bold text-slate-800 dark:text-slate-100 sm:w-48 shrink-0">
          ({question.numberLabel}) {ff.fieldLabel ?? 'Điền 1 từ:'}
        </span>
        <div className="flex-1 flex items-center gap-2">
          {ff.prefixUnit && (
            <span className="font-bold text-slate-500">{ff.prefixUnit}</span>
          )}
          <input
            type="text"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={draftValue}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Nhập đáp án..."
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base font-semibold focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
          {ff.suffixUnit && (
            <span className="text-xs font-semibold text-slate-500">
              {ff.suffixUnit}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (
    question.type === 'matching' ||
    question.type === 'dialogue_match' ||
    question.type === 'listening_matching'
  ) {
    const mq = question as MatchingQuestion;
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
        <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-bold mr-2">
            {mq.numberLabel}
          </span>
          {mq.prompt}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {mq.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              title={opt.text}
              className={`w-9 h-9 rounded-xl border text-xs font-bold transition ${
                draftValue === opt.id
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {opt.id}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const mcq = question as McqQuestion;
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
      <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-bold mr-2">
          {mcq.numberLabel}
        </span>
        {mcq.prompt}
      </p>
      <div className="grid grid-cols-1 gap-1.5">
        {mcq.options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`w-full text-left px-3 py-2.5 rounded-xl border text-sm flex items-center gap-2.5 transition ${
              draftValue === opt.id
                ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 text-teal-900 dark:text-teal-200 font-bold'
                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center shrink-0 ${
                draftValue === opt.id
                  ? 'bg-teal-700 text-white'
                  : 'bg-white dark:bg-slate-700'
              }`}
            >
              {opt.id}
            </span>
            <div>
              <span>{opt.text}</span>
              {opt.visualHintVi && (
                <span className="block text-xs opacity-75">
                  🖼️ {opt.visualHintVi}
                </span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

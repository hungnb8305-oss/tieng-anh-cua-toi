import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileText,
  Headphones,
  Image,
  ListChecks,
  MessageSquare,
  MessagesSquare,
  Mic,
  PenTool,
  Radio,
  Signpost,
  Timer,
} from 'lucide-react';
import {
  PRACTICE_PARTS_CATALOG,
  PracticePartKey,
  SkillGroup,
} from '../data/exercises';
import { useStudy } from '../context/StudyContext';

const PART_ICONS: Record<PracticePartKey, React.ComponentType<{ className?: string }>> = {
  p1: Signpost,
  p2: CheckCircle2,
  p3a: MessageSquare,
  p3b: MessagesSquare,
  p4: FileText,
  p5: BookOpen,
  p7_cloze: PenTool,
  p7_form: ClipboardList,
  writing: PenTool,
  l1: Image,
  l2: ListChecks,
  l3: Headphones,
  l4: ClipboardList,
  l5: Radio,
  speaking: Mic,
};

type FilterTab = 'all' | SkillGroup;

export const PracticeHubPage: React.FC = () => {
  const { vocabList, masteredCount, exerciseProgressMap, stats } = useStudy();
  const [activeTab, setActiveTab] = useState<FilterTab>('all');

  const filteredCatalog =
    activeTab === 'all'
      ? PRACTICE_PARTS_CATALOG
      : PRACTICE_PARTS_CATALOG.filter((c) => c.skillGroup === activeTab);

  const mockCount = stats.mockExamHistory?.length ?? 0;

  return (
    <div className="space-y-4">
      {/* Thẻ Chế độ Thi thử bấm giờ */}
      <Link
        to="/mock-exam"
        className="block bg-slate-900 dark:bg-slate-800 text-white rounded-2xl p-4 sm:p-5 shadow-xs space-y-2 border border-slate-800 dark:border-slate-700 hover:border-teal-500 transition active:scale-[0.99]"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-400/20 text-amber-300 text-xs font-bold">
            <Timer className="w-3.5 h-3.5" />
            <span>Chế độ Thi thử bấm giờ</span>
          </span>
          {mockCount > 0 && (
            <span className="text-xs text-slate-300">
              Đã thi {mockCount} lần
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-extrabold text-base sm:text-lg">
              Tạo đề thi thử theo Part & Đồng hồ đếm ngược
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Làm bài không lộ đáp án • Tự động nộp khi hết giờ • Xem bảng điểm từng Part
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-teal-400 shrink-0" />
        </div>
      </Link>

      {/* Thanh tiêu đề & lọc nhóm kỹ năng */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Kho 161 bộ đề từ PDF (Đủ 4 kỹ năng Đọc • Viết • Nghe • Nói)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Chọn nhóm kỹ năng để luyện từng đề có giải thích tiếng Việt ngay.
          </p>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              ['all', 'Tất cả'],
              ['reading_writing', 'Reading & P7'],
              ['writing', 'Writing AI (22)'],
              ['listening', 'Listening'],
              ['speaking', 'Speaking (22)'],
            ] as const
          ).map(([tabKey, label]) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => setActiveTab(tabKey)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                activeTab === tabKey
                  ? 'bg-teal-700 text-white shadow-2xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Thẻ Từ vựng Part 6 */}
      {(activeTab === 'all' || activeTab === 'reading_writing') && (
        <Link
          to="/vocab"
          className="block bg-gradient-to-br from-teal-700 to-teal-900 text-white rounded-2xl p-4 shadow-xs space-y-2 transition active:scale-[0.99]"
        >
          <div className="flex items-center justify-between">
            <span className="px-2.5 py-0.5 rounded-lg bg-white/15 text-teal-100 text-xs font-bold">
              Part 6 • Trọng tâm Từ vựng
            </span>
            <span className="text-xs font-semibold text-teal-100">
              Đã thuộc {masteredCount}/{vocabList.length} từ
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-base">
                Đoán từ theo định nghĩa ({vocabList.length} thẻ từ / 231 câu PDF)
              </h3>
              <p className="text-xs text-teal-100/90 mt-0.5">
                Chế độ Flashcard lật thẻ + Gõ từ vào ô “_” + Lặp lại ngắt quãng SM-2
              </p>
            </div>
            <ArrowRight className="w-5 h-5 shrink-0" />
          </div>
        </Link>
      )}

      {/* Danh sách 15 học phần */}
      <div className="space-y-3">
        {filteredCatalog.map((catalog) => {
          const Icon = PART_ICONS[catalog.key];
          const completedSets = catalog.sets.filter((s) => {
            const prog = exerciseProgressMap[s.id];
            return prog && Object.keys(prog.answers).length >= s.questions.length;
          }).length;

          const totalAnswered = catalog.sets.reduce((sum, s) => {
            const prog = exerciseProgressMap[s.id];
            return sum + (prog ? Object.keys(prog.answers).length : 0);
          }, 0);

          const totalCorrect = catalog.sets.reduce((sum, s) => {
            const prog = exerciseProgressMap[s.id];
            return sum + (prog ? prog.correctCount : 0);
          }, 0);

          const accuracy =
            totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : null;

          const iconColor =
            catalog.skillGroup === 'listening'
              ? 'bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300'
              : catalog.skillGroup === 'speaking'
              ? 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
              : catalog.skillGroup === 'writing'
              ? 'bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
              : 'bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300';

          return (
            <Link
              key={catalog.key}
              to={`/practice/${catalog.key}`}
              className="block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-teal-500/70 p-4 space-y-3 shadow-2xs transition active:scale-[0.99]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconColor}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                        {catalog.badge}
                      </span>
                      {accuracy !== null && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                          Đạt {accuracy}%
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white mt-0.5">
                      {catalog.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {catalog.subtitle}
                    </p>
                  </div>
                </div>

                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    Hoàn thành: <strong>{completedSets}</strong>/{catalog.sets.length} đề
                  </span>
                  <span>{totalAnswered} mục đã làm</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    style={{
                      width: `${Math.round(
                        (completedSets / Math.max(1, catalog.sets.length)) * 100
                      )}%`,
                    }}
                    className="h-full bg-teal-600 rounded-full transition-all"
                  />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

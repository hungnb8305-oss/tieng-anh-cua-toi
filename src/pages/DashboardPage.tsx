import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  BookPlus,
  ClipboardCheck,
  Clock,
  Flame,
  Keyboard,
  Layers,
  Mic,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { getLast7DaysActivity } from '../lib/stats';
import { PRACTICE_PARTS_CATALOG } from '../data/exercises';

export const DashboardPage: React.FC = () => {
  const {
    vocabList,
    dueWords,
    hardWords,
    masteredCount,
    learnedCount,
    customVocabList,
    customDueCount,
    customMasteredCount,
    todayReviewedCount,
    exerciseProgressMap,
    stats,
  } = useStudy();

  const chartDays = useMemo(
    () => getLast7DaysActivity(stats.dailyHistory),
    [stats.dailyHistory]
  );

  const maxDailyCount = useMemo(
    () => Math.max(5, ...chartDays.map((d) => d.reviewedCount)),
    [chartDays]
  );

  const masteryPercent = vocabList.length
    ? Math.round((masteredCount / vocabList.length) * 100)
    : 0;

  return (
    <div className="space-y-5">
      {/* Thẻ kêu gọi hành động chính */}
      <section className="rounded-2xl bg-gradient-to-br from-teal-700 to-teal-900 text-white p-5 shadow-sm space-y-4">
        <div className="space-y-1">
          <p className="text-teal-200 text-xs font-semibold uppercase tracking-wider">
            Mục tiêu hôm nay • Từ vựng & Luyện đề A2
          </p>
          <h2 className="text-2xl font-bold leading-snug">
            {dueWords.length > 0
              ? `Bạn có ${dueWords.length} từ cần ôn tập`
              : 'Tuyệt vời! Bạn đã hoàn thành lịch ôn từ hôm nay'}
          </h2>
          <p className="text-sm text-teal-100/90">
            Hoạt động hôm nay: <strong>{todayReviewedCount}</strong> câu • Đã học qua:{' '}
            <strong>
              {learnedCount}/{vocabList.length}
            </strong>{' '}
            thẻ từ
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <Link
            to="/vocab?mode=flashcard"
            className="py-3 px-3.5 rounded-xl bg-white text-teal-900 font-semibold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition"
          >
            <Layers className="w-4 h-4 text-teal-700" />
            <span>Học Flashcard</span>
          </Link>
          <Link
            to="/vocab?mode=spelling"
            className="py-3 px-3.5 rounded-xl bg-teal-600/70 hover:bg-teal-600 border border-teal-400/30 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition"
          >
            <Keyboard className="w-4 h-4" />
            <span>Luyện Gõ từ</span>
          </Link>
        </div>
      </section>

      {/* Thẻ riêng cho phần "Từ vựng cập nhật" (Độc lập với Part 6) */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200 dark:border-indigo-900/70 p-4 flex items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <BookPlus className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
              Từ vựng cập nhật ({customVocabList.length} từ riêng)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Đã thuộc {customMasteredCount} • Cần ôn {customDueCount} (Tách riêng khỏi Part 6)
            </p>
          </div>
        </div>

        <Link
          to="/custom-vocab"
          className="shrink-0 px-3.5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold inline-flex items-center gap-1 transition"
        >
          <span>Mở kho riêng</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>

      {/* Thẻ tính năng "Nói" (Mục 15.1 – 10 chủ đề phỏng vấn cá nhân) */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-900/70 p-4 flex items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Mic className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
              Nói (10 chủ đề 15.1 • 54 câu hỏi A2)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Đúng 10 chủ đề của bạn + các câu hỏi A2 hay gặp, bấm Mic tập nói &amp; chấm điểm
            </p>
          </div>
        </div>

        <Link
          to="/speaking"
          className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1 transition"
        >
          <span>Tập nói</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>

      {/* 4 ô chỉ số cốt lõi */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Streak hiện tại</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">
              {stats.streakDays} ngày
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Từ đã thuộc</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">
              {masteredCount}/{vocabList.length}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Đến hạn SM-2</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">
              {dueWords.length} từ
            </p>
          </div>
        </div>

        <Link
          to="/hard-words"
          className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-700 flex items-center gap-3 transition"
        >
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <Bookmark className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Sổ từ khó</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">
              {hardWords.length} từ
            </p>
          </div>
        </Link>
      </section>

      {/* Biểu đồ hoạt động 7 ngày gần nhất */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 space-y-4">
        <div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            Hoạt động 7 ngày qua
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tổng số câu từ vựng & bài tập đã làm mỗi ngày (Kỷ lục: {stats.longestStreak} ngày)
          </p>
        </div>

        <div className="grid grid-cols-7 gap-2 items-end h-32 pt-4">
          {chartDays.map((day) => {
            const heightPct =
              day.reviewedCount === 0
                ? 8
                : Math.max(16, Math.round((day.reviewedCount / maxDailyCount) * 100));

            return (
              <div
                key={day.date}
                className="flex flex-col items-center justify-end h-full gap-1.5"
              >
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {day.reviewedCount > 0 ? day.reviewedCount : ''}
                </span>
                <div className="w-full flex-1 flex items-end justify-center">
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full max-w-[28px] rounded-t-lg transition-all ${
                      day.reviewedCount === 0
                        ? 'bg-slate-100 dark:bg-slate-800'
                        : day.isToday
                        ? 'bg-teal-600 dark:bg-teal-500'
                        : 'bg-teal-300 dark:bg-teal-700/80'
                    }`}
                  />
                </div>
                <span
                  className={`text-[11px] ${
                    day.isToday
                      ? 'font-bold text-teal-700 dark:text-teal-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Điểm & Tiến độ từng Part */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            Điểm & Tiến độ từng Part
          </h3>
          <Link
            to="/practice"
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 inline-flex items-center gap-1"
          >
            <span>Vào kho đề</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="space-y-3.5">
          {/* Part 6 */}
          <Link to="/vocab" className="block space-y-1.5 group">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="font-medium flex items-center gap-2 group-hover:text-teal-700 dark:group-hover:text-teal-400">
                <BookOpen className="w-4 h-4 text-teal-600 shrink-0" />
                <span>Part 6 • Từ vựng ({vocabList.length} thẻ từ)</span>
              </span>
              <span className="font-bold text-teal-700 dark:text-teal-400">
                {masteryPercent}% thuộc
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${masteryPercent}%` }}
                className="h-full bg-teal-600 rounded-full transition-all"
              />
            </div>
          </Link>

          {/* Các Part Luyện đề (P2, P3a, P4, P5, P7) */}
          {PRACTICE_PARTS_CATALOG.map((cat) => {
            const completed = cat.sets.filter((s) => {
              const p = exerciseProgressMap[s.id];
              return p && Object.keys(p.answers).length >= s.questions.length;
            }).length;
            const answeredQ = cat.sets.reduce((sum, s) => {
              const p = exerciseProgressMap[s.id];
              return sum + (p ? Object.keys(p.answers).length : 0);
            }, 0);
            const correctQ = cat.sets.reduce((sum, s) => {
              const p = exerciseProgressMap[s.id];
              return sum + (p ? p.correctCount : 0);
            }, 0);
            const pctSets = Math.round((completed / Math.max(1, cat.sets.length)) * 100);
            const acc = answeredQ > 0 ? Math.round((correctQ / answeredQ) * 100) : null;

            return (
              <Link
                key={cat.key}
                to={`/practice/${cat.key}`}
                className="block space-y-1.5 group"
              >
                <div className="flex items-center justify-between text-xs sm:text-sm gap-2">
                  <span className="font-medium flex items-center gap-2 group-hover:text-teal-700 dark:group-hover:text-teal-400 truncate">
                    <ClipboardCheck className="w-4 h-4 text-teal-600 shrink-0" />
                    <span className="truncate">
                      {cat.badge} ({completed}/{cat.sets.length} đề)
                    </span>
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-300 shrink-0">
                    {acc !== null ? `Đúng ${acc}%` : 'Chưa làm'}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    style={{ width: `${pctSets}%` }}
                    className="h-full bg-emerald-500 rounded-full transition-all"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};

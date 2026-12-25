import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleDot,
  FileText,
  Headphones,
} from 'lucide-react';
import { getPartCatalogByKey } from '../data/exercises';
import { useStudy } from '../context/StudyContext';

export const PartExercisesPage: React.FC = () => {
  const { partKey } = useParams<{ partKey: string }>();
  const { exerciseProgressMap } = useStudy();
  const catalog = getPartCatalogByKey(partKey);

  if (!catalog) {
    return <Navigate to="/practice" replace />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link
          to="/practice"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại Luyện đề</span>
        </Link>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-1">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          {catalog.badge}
        </span>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {catalog.title}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{catalog.subtitle}</p>
      </div>

      <div className="space-y-2.5">
        {catalog.sets.map((set) => {
          const prog = exerciseProgressMap[set.id];
          const answeredCount = prog ? Object.keys(prog.answers).length : 0;
          const totalCount = set.questions.length;
          const isCompleted = answeredCount >= totalCount;
          const isInProgress = answeredCount > 0 && answeredCount < totalCount;

          return (
            <Link
              key={set.id}
              to={`/practice/${catalog.key}/${set.id}`}
              className="block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-teal-500/70 p-4 flex items-center justify-between gap-3 transition active:scale-[0.99]"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    isCompleted
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                      : isInProgress
                      ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : isInProgress ? (
                    <CircleDot className="w-5 h-5" />
                  ) : set.audioTrack ? (
                    <Headphones className="w-4 h-4" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                </div>

                <div className="min-w-0">
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                    {set.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {set.audioTrack && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold">
                        {set.audioTrack.fileName}
                      </span>
                    )}
                    <span>
                      {set.partSubType === 'speaking'
                        ? '5 cặp hỏi – đáp'
                        : `${totalCount} câu`}
                    </span>
                    <span>• Trang {set.source_page} PDF</span>
                    {isCompleted && prog && (
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        •{' '}
                        {set.partSubType === 'speaking'
                          ? 'Đã luyện xong'
                          : `Điểm: ${prog.correctCount}/${totalCount} (Cao nhất: ${prog.bestCorrectCount}/${totalCount})`}
                      </span>
                    )}
                    {isInProgress && (
                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                        • Đang làm {answeredCount}/{totalCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
            </Link>
          );
        })}
      </div>
    </div>
  );
};

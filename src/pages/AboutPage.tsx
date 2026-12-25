import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle,
  FileCheck2,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';

export const AboutPage: React.FC = () => {
  const { vocabList, changelog, resetAllProgress } = useStudy();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const handleReset = async () => {
    await resetAllProgress();
    setConfirmReset(false);
    setResetDone(true);
    window.setTimeout(() => setResetDone(false), 3000);
  };

  return (
    <div className="space-y-4">
      {/* Giới thiệu & Nguồn tài liệu */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 font-semibold text-xs uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4" />
          <span>Giới thiệu & Lưu ý sử dụng</span>
        </div>

        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Ứng dụng học Từ vựng & Luyện đề Tiếng Anh A2
        </h2>

        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Đây là ứng dụng web (PWA) phục vụ mục đích <strong>học tập cá nhân và lưu hành nội bộ</strong>,
          giúp người học Việt Nam rèn luyện vốn từ vựng và làm quen các dạng bài đọc, nghe, viết
          trình độ tiếng Anh sơ cấp A2 trên điện thoại (hỗ trợ chạy ngoại tuyến).
        </p>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed">
          <p className="font-semibold text-slate-800 dark:text-slate-100">
            Nguồn tài liệu & Bản quyền:
          </p>
          <p>
            • Nội dung bài tập được số hóa, biên tập và bổ sung nghĩa tiếng Việt từ tài liệu tổng
            hợp ôn tập nội bộ <code>BAN_TONG_HOP_A2_Day_du.pdf</code> (tài liệu giảng dạy tổng hợp).
          </p>
          <p>
            • Ứng dụng hoàn toàn độc lập, không đại diện, không liên kết và không sử dụng bất kỳ
            nhãn hiệu hay biểu trưng thương mại của tổ chức khảo thí nào.
          </p>
          <p>
            • Do tài liệu gốc không kèm đáp án chính thức, toàn bộ đáp án và giải thích hiện được
            biên soạn tự động và gắn cờ <code>verified: false</code> để người quản trị rà soát.
          </p>
        </div>
      </section>

      {/* Nhật ký làm sạch dữ liệu PDF (gộp từ trùng & sửa lỗi chính tả) */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold text-base">
            <FileCheck2 className="w-5 h-5 text-teal-600" />
            <h3>Nhật ký chuẩn hóa dữ liệu ({changelog.length})</h3>
          </div>
          <span className="text-xs text-slate-500">{vocabList.length} thẻ từ / 231 câu</span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Danh sách các mục từ trùng lặp đã được gộp và các lỗi đánh máy trong PDF gốc đã được chỉnh
          sửa khi trích xuất Part 6:
        </p>

        <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
          {changelog.map((entry) => (
            <div
              key={entry.id}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 text-xs space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  {entry.word}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md font-semibold text-[10px] uppercase ${
                    entry.change_type === 'duplicate_merged'
                      ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                      : entry.change_type === 'ambiguity_note'
                      ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  }`}
                >
                  {entry.change_type === 'duplicate_merged'
                    ? 'Gộp từ trùng'
                    : entry.change_type === 'underscore_count_fixed'
                    ? 'Sửa số ô "_"'
                    : entry.change_type === 'ambiguity_note'
                    ? 'Ghi chú ngữ pháp'
                    : 'Sửa lỗi chính tả'}
                </span>
              </div>
              <p className="text-slate-500 dark:text-slate-400">
                Câu PDF: {entry.pdf_question_numbers.join(', ')} (Trang{' '}
                {entry.source_pages.join(', ')})
              </p>
              <p className="text-slate-700 dark:text-slate-300">{entry.reason_vi}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Quản lý dữ liệu cá nhân trên thiết bị */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h3 className="font-bold text-base text-slate-900 dark:text-white">
          Dữ liệu học tập trên thiết bị
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Tiến độ học và lịch ôn SM-2 đang được lưu cục bộ bằng IndexedDB (bọc qua lớp{' '}
          <code>IStorageAdapter</code> sẵn sàng chuyển sang Supabase).
        </p>

        {resetDone && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            <span>Đã đặt lại toàn bộ tiến độ học về ban đầu.</span>
          </div>
        )}

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/70 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold transition"
          >
            <Trash2 className="w-4 h-4" />
            <span>Xóa & đặt lại tiến độ học</span>
          </button>
        ) : (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 space-y-2.5">
            <p className="text-xs font-semibold text-rose-800 dark:text-rose-200 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Bạn chắc chắn muốn xóa toàn bộ lịch ôn SM-2 và streak hiện tại?</span>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="px-3.5 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold"
              >
                Đồng ý xóa
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-700"
              >
                Hủy
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

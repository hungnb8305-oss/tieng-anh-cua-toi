import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Keyboard,
  Languages,
  Layers,
  ListPlus,
  Plus,
  RefreshCw,
  Search,
  Shuffle,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { CustomVocabItem, QuestionAttemptResult } from '../types';
import {
  compareCategoryLabels,
  createCustomVocabItem,
  customItemToStudyCard,
  parseBulkCustomVocab,
} from '../lib/customVocab';
import { isDueForReview, isWordMastered, SM2Quality } from '../lib/sm2';
import { SpeakButton } from '../components/SpeakButton';
import { FlashcardView } from '../components/FlashcardView';
import { DefinitionSpellingQuestionView } from '../components/questions/DefinitionSpellingQuestion';
import { EnToViPracticeView, EnToViSubMode } from '../components/EnToViPracticeView';

type CustomTab = 'manage' | 'en_to_vi' | 'flashcard' | 'spelling';
type FormPanelMode = 'closed' | 'single' | 'bulk';

export const CustomVocabPage: React.FC = () => {
  const {
    customVocabList,
    customProgressMap,
    customDueCount,
    customMasteredCount,
    upsertCustomVocab,
    importCustomVocabBatch,
    removeCustomVocab,
    reviewCustomVocab,
  } = useStudy();

  const [tab, setTab] = useState<CustomTab>('manage');
  const [panelMode, setPanelMode] = useState<FormPanelMode>('closed');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);

  // State form thêm/sửa 1 từ
  const [word, setWord] = useState('');
  const [pos, setPos] = useState('');
  const [pronHint, setPronHint] = useState('');
  const [meaningVi, setMeaningVi] = useState('');
  const [category, setCategory] = useState('Chung');
  const [example, setExample] = useState('');
  const [definitionEn, setDefinitionEn] = useState('');
  const [note, setNote] = useState('');

  // State nhập nhanh nhiều từ
  const [bulkText, setBulkText] = useState('');
  const [bulkCategory, setBulkCategory] = useState('Chung');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Tìm kiếm & lọc nhóm
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // State phiên ôn Flashcard / Gõ từ / Dịch Anh -> Việt riêng
  const [queueFilter, setQueueFilter] = useState<'due' | 'all'>('all');
  const [enToViSubMode, setEnToViSubMode] = useState<EnToViSubMode>('typing');
  const [studyQueueIds, setStudyQueueIds] = useState<string[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [doneInSession, setDoneInSession] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of customVocabList) {
      map.set(item.category, (map.get(item.category) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) =>
      compareCategoryLabels(a[0], b[0])
    );
  }, [customVocabList]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customVocabList.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.meaning_vi.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [customVocabList, selectedCategory, searchQuery]);

  // Dựng hàng đợi học riêng khi chuyển qua tab Anh -> Việt / Flashcard / Gõ từ
  const buildStudyQueue = (
    cat: string,
    qFilter: 'due' | 'all',
    randomize: boolean = false
  ) => {
    const now = new Date();
    const byCat =
      cat === 'all'
        ? customVocabList
        : customVocabList.filter((w) => w.category === cat);
    const list =
      qFilter === 'due'
        ? byCat.filter((w) => isDueForReview(customProgressMap[w.id], now))
        : byCat;
    const ids = list.map((w) => w.id);
    if (randomize) {
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
    }
    setStudyQueueIds(ids);
    setCurrentIdx(0);
    setDoneInSession(0);
  };

  useEffect(() => {
    if (tab === 'en_to_vi' || tab === 'flashcard' || tab === 'spelling') {
      buildStudyQueue(selectedCategory, queueFilter);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, selectedCategory, queueFilter, customVocabList.length]);

  const resetForm = () => {
    setEditingId(undefined);
    setWord('');
    setPos('');
    setPronHint('');
    setMeaningVi('');
    setCategory(selectedCategory === 'all' ? 'Chung' : selectedCategory);
    setExample('');
    setDefinitionEn('');
    setNote('');
  };

  const openAddSingle = () => {
    resetForm();
    setPanelMode('single');
  };

  const openEditSingle = (item: CustomVocabItem) => {
    setEditingId(item.id);
    setWord(item.word);
    setPos(item.pos ?? '');
    setPronHint(item.pronunciationHint ?? '');
    setMeaningVi(item.meaning_vi);
    setCategory(item.category);
    setExample(item.example ?? '');
    setDefinitionEn(item.definition_en ?? '');
    setNote(item.note ?? '');
    setPanelMode('single');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim() || !meaningVi.trim()) return;

    const existing = editingId
      ? customVocabList.find((x) => x.id === editingId)
      : undefined;

    const created = createCustomVocabItem({
      id: editingId,
      orderIndex: existing?.orderIndex,
      word,
      pos,
      pronunciationHint: pronHint,
      meaning_vi: meaningVi,
      category,
      example,
      definition_en: definitionEn,
      note,
    });

    if (existing) {
      created.createdAt = existing.createdAt;
    }

    await upsertCustomVocab(created);
    setStatusBanner(
      editingId
        ? `Đã cập nhật từ "${created.word}".`
        : `Đã thêm từ "${created.word}" vào Từ vựng cập nhật.`
    );
    resetForm();
    setPanelMode('closed');
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const { items, skippedLines } = parseBulkCustomVocab(bulkText, bulkCategory);
    if (items.length === 0) {
      setStatusBanner(
        'Chưa tách được từ nào. Hãy nhập theo dạng: từ - nghĩa tiếng Việt (mỗi từ 1 dòng).'
      );
      return;
    }
    await importCustomVocabBatch(items);
    const skipMsg =
      skippedLines.length > 0
        ? ` (Bỏ qua ${skippedLines.length} dòng thiếu nghĩa)`
        : '';
    setStatusBanner(`Đã thêm thành công ${items.length} từ mới!${skipMsg}`);
    setBulkText('');
    setPanelMode('closed');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(customVocabList, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tu-vung-cap-nhat-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJsonFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        throw new Error('File JSON phải là một mảng danh sách từ.');
      }
      const validItems: CustomVocabItem[] = parsed
        .filter((x) => x && typeof x.word === 'string' && typeof x.meaning_vi === 'string')
        .map((x) =>
          createCustomVocabItem({
            id: typeof x.id === 'string' ? x.id : undefined,
            word: x.word,
            pos: x.pos,
            meaning_vi: x.meaning_vi,
            definition_en: x.definition_en,
            example: x.example,
            category: x.category || 'Chung',
            note: x.note,
          })
        );
      await importCustomVocabBatch(validItems);
      setStatusBanner(`Đã nhập ${validItems.length} từ từ file JSON.`);
    } catch {
      setStatusBanner('File JSON không đúng định dạng Từ vựng cập nhật.');
    } finally {
      e.target.value = '';
    }
  };

  const customMap = useMemo(
    () => new Map(customVocabList.map((w) => [w.id, w])),
    [customVocabList]
  );
  const currentCustomItem = studyQueueIds[currentIdx]
    ? customMap.get(studyQueueIds[currentIdx])
    : undefined;
  const currentStudyCard = useMemo(
    () => (currentCustomItem ? customItemToStudyCard(currentCustomItem) : undefined),
    [currentCustomItem]
  );

  const advanceStudy = (id: string, q: SM2Quality) => {
    setDoneInSession((c) => c + 1);
    if (q < 3) {
      setStudyQueueIds((prev) => [...prev, id]);
    }
    setCurrentIdx((i) => i + 1);
  };

  return (
    <div className="space-y-4">
      {/* Đầu trang Từ vựng cập nhật (Tách biệt hoàn toàn với Part 6) */}
      <section className="rounded-2xl bg-gradient-to-br from-indigo-700 to-teal-800 text-white p-5 shadow-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="px-2.5 py-0.5 rounded-lg bg-white/15 text-indigo-100 text-xs font-bold">
            Học phần riêng • Độc lập với Part 6
          </span>
          <span className="text-xs font-semibold text-indigo-100">
            Thuộc {customMasteredCount}/{customVocabList.length} • Cần ôn {customDueCount}
          </span>
        </div>
        <h2 className="text-xl font-extrabold">Từ vựng cập nhật ({customVocabList.length} từ)</h2>
        <p className="text-xs sm:text-sm text-indigo-100/90 leading-relaxed">
          Kho từ mới do riêng bạn quản lý, phân nhóm và ôn tập bằng Dịch Anh → Việt, Flashcard &amp;
          Gõ từ với lịch lặp lại SM-2 độc lập.
        </p>
      </section>

      {/* 4 Tab chức năng trong Từ vựng cập nhật */}
      <div className="grid grid-cols-4 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab('manage')}
          className={`py-2.5 px-1 rounded-xl text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 transition ${
            tab === 'manage'
              ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-teal-300 shadow-2xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <ListPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">Danh sách</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('en_to_vi')}
          className={`py-2.5 px-1 rounded-xl text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 transition ${
            tab === 'en_to_vi'
              ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-teal-300 shadow-2xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Languages className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">Anh → Việt</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('flashcard')}
          className={`py-2.5 px-1 rounded-xl text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 transition ${
            tab === 'flashcard'
              ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-teal-300 shadow-2xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">Flashcard</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('spelling')}
          className={`py-2.5 px-1 rounded-xl text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1 transition ${
            tab === 'spelling'
              ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-teal-300 shadow-2xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Keyboard className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">Gõ từ</span>
        </button>
      </div>

      {statusBanner && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-medium flex items-center justify-between gap-2">
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-emerald-700 dark:text-emerald-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Bộ lọc Nhóm từ dùng chung cho cả 3 tab */}
      {categories.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              selectedCategory === 'all'
                ? 'bg-indigo-700 text-white border-indigo-700'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
            }`}
          >
            Tất cả nhóm ({customVocabList.length})
          </button>
          {categories.map(([catName, count]) => (
            <button
              key={catName}
              type="button"
              onClick={() => setSelectedCategory(catName)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                selectedCategory === catName
                  ? 'bg-indigo-700 text-white border-indigo-700'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              }`}
            >
              {catName} ({count})
            </button>
          ))}
        </div>
      )}

      {/* ==================== TAB 1: QUẢN LÝ & THÊM TỪ ==================== */}
      {tab === 'manage' && (
        <div className="space-y-4">
          {/* Hàng nút thao tác thêm từ */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openAddSingle}
              className="flex-1 min-w-[140px] py-2.5 px-3.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-2xs transition"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm 1 từ mới</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setPanelMode((m) => (m === 'bulk' ? 'closed' : 'bulk'))
              }
              className="flex-1 min-w-[150px] py-2.5 px-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-2xs transition"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Dán nhanh từ Excel / Text</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              title="Tải file sao lưu JSON"
              className="py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Nhập từ file JSON đã sao lưu"
              className="py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Nhập JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJsonFile}
              className="hidden"
            />
          </div>

          {/* Form Thêm / Sửa 1 từ */}
          {panelMode === 'single' && (
            <form
              onSubmit={handleSaveSingle}
              className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-indigo-500/70 p-4 sm:p-5 space-y-3 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  {editingId ? 'Chỉnh sửa từ vựng' : 'Thêm từ vựng mới'}
                </h3>
                <button
                  type="button"
                  onClick={() => setPanelMode('closed')}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Từ tiếng Anh *
                  </label>
                  <input
                    type="text"
                    required
                    value={word}
                    onChange={(e) => setWord(e.target.value)}
                    placeholder="Ví dụ: deadline, wake up..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Loại từ
                  </label>
                  <input
                    type="text"
                    value={pos}
                    onChange={(e) => setPos(e.target.value)}
                    placeholder="danh từ, động từ..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Cách đọc gợi ý
                  </label>
                  <input
                    type="text"
                    value={pronHint}
                    onChange={(e) => setPronHint(e.target.value)}
                    placeholder="/uếch ắp/..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Nghĩa tiếng Việt *
                  </label>
                  <input
                    type="text"
                    required
                    value={meaningVi}
                    onChange={(e) => setMeaningVi(e.target.value)}
                    placeholder="Ví dụ: hạn chót, tự tin..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Nhóm / Chủ đề
                  </label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Công việc, Tuần 1..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Câu ví dụ tiếng Anh (tùy chọn)
                </label>
                <input
                  type="text"
                  value={example}
                  onChange={(e) => setExample(e.target.value)}
                  placeholder="Ví dụ: We must finish the report before the deadline."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Định nghĩa tiếng Anh hoặc Ghi chú nhớ từ (tùy chọn)
                </label>
                <input
                  type="text"
                  value={definitionEn}
                  onChange={(e) => setDefinitionEn(e.target.value)}
                  placeholder="Nếu để trống, thẻ học sẽ hiện Nghĩa tiếng Việt để bạn đoán từ tiếng Anh"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-sm transition"
                >
                  {editingId ? 'Lưu thay đổi' : 'Lưu vào Từ vựng cập nhật'}
                </button>
                <button
                  type="button"
                  onClick={() => setPanelMode('closed')}
                  className="py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-sm"
                >
                  Hủy
                </button>
              </div>
            </form>
          )}

          {/* Form Dán hàng loạt từ Excel / Văn bản */}
          {panelMode === 'bulk' && (
            <form
              onSubmit={handleBulkImport}
              className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-teal-500/70 p-4 sm:p-5 space-y-3 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Dán nhanh nhiều từ một lúc (từ Excel hoặc Notepad)
                </h3>
                <button
                  type="button"
                  onClick={() => setPanelMode('closed')}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Copy trực tiếp các cột từ <strong>Excel</strong> dán vào ô dưới, hoặc gõ mỗi dòng 1
                từ theo cú pháp: <br />
                <code>từ tiếng Anh - nghĩa tiếng Việt</code> hoặc{' '}
                <code>từ | nghĩa | câu ví dụ | từ loại</code>
              </p>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Xếp vào Nhóm / Chủ đề:
                </label>
                <input
                  type="text"
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value)}
                  placeholder="Ví dụ: Tuần 1, Giao tiếp, Đuôi từ..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>

              <textarea
                rows={6}
                required
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={`reliable | đáng tin cậy | She is a very reliable friend. | adj\nappointment - cuộc hẹn\nconfident : tự tin`}
                className="w-full p-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-teal-600"
              />

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm transition"
                >
                  Nhập toàn bộ danh sách
                </button>
                <button
                  type="button"
                  onClick={() => setPanelMode('closed')}
                  className="py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-sm"
                >
                  Đóng
                </button>
              </div>
            </form>
          )}

          {/* Ô tìm kiếm từ */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm từ tiếng Anh, nghĩa tiếng Việt hoặc nhóm..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          {/* Danh sách từ đã thêm */}
          {filteredList.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
              <p className="font-bold text-slate-700 dark:text-slate-200">
                Chưa có từ nào phù hợp
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bấm nút <strong>“Thêm 1 từ mới”</strong> hoặc{' '}
                <strong>“Dán nhanh từ Excel / Text”</strong> ở trên để bắt đầu xây dựng sổ từ riêng
                của bạn.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredList.map((item) => {
                const prog = customProgressMap[item.id];
                const mastered = isWordMastered(prog);
                const learned = prog && (prog.rightCount > 0 || prog.wrongCount > 0);

                return (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {item.orderIndex !== undefined && (
                            <span className="text-xs font-mono font-bold text-slate-400">
                              #{item.orderIndex}
                            </span>
                          )}
                          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                            {item.word}
                          </h3>
                          {item.pronunciationHint && (
                            <span className="text-xs sm:text-sm font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-md">
                              {item.pronunciationHint}
                            </span>
                          )}
                          {item.pos && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium">
                              {item.pos}
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
                            {item.category}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                              mastered
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : learned
                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {mastered ? 'Đã thuộc' : learned ? 'Đang học' : 'Mới'}
                          </span>
                        </div>
                        <p className="text-sm sm:text-base font-semibold text-teal-700 dark:text-teal-300">
                          {item.meaning_vi}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <SpeakButton text={item.word} size="sm" />
                        <button
                          type="button"
                          onClick={() => openEditSingle(item)}
                          title="Sửa từ này"
                          className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeCustomVocab(item.id)}
                          title="Xóa từ này"
                          className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {item.definition_en && (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                        Định nghĩa: “{item.definition_en}”
                      </p>
                    )}
                    {item.example && (
                      <p className="text-xs sm:text-sm italic text-slate-500 dark:text-slate-400">
                        Ví dụ: “{item.example}”
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2, 3, 4: DỊCH ANH -> VIỆT, FLASHCARD & GÕ TỪ ==================== */}
      {(tab === 'en_to_vi' || tab === 'flashcard' || tab === 'spelling') && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {studyQueueIds.length > 0 && currentIdx < studyQueueIds.length
                ? `Thẻ ${currentIdx + 1} / ${studyQueueIds.length} (Đã ôn ${doneInSession})`
                : `Đã hoàn tất phiên ôn (${doneInSession} lượt)`}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => buildStudyQueue(selectedCategory, queueFilter, true)}
                title="Trộn ngẫu nhiên thứ tự từ trong nhóm này"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-semibold hover:border-indigo-400 transition"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Trộn từ</span>
              </button>

              <div className="inline-flex rounded-lg bg-slate-200/70 dark:bg-slate-900 p-0.5">
                <button
                  type="button"
                  onClick={() => setQueueFilter('due')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                    queueFilter === 'due'
                      ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-500'
                  }`}
                >
                  Đến hạn SM-2
                </button>
                <button
                  type="button"
                  onClick={() => setQueueFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                    queueFilter === 'all'
                      ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-teal-300 shadow-2xs'
                      : 'text-slate-500'
                  }`}
                >
                  Ôn tất cả
                </button>
              </div>
            </div>
          </div>

          {!currentStudyCard || !currentCustomItem ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {customVocabList.length === 0
                    ? 'Kho Từ vựng cập nhật đang trống'
                    : 'Bạn đã ôn hết các từ trong hàng đợi này!'}
                </h3>
                <p className="text-xs text-slate-500">
                  {customVocabList.length === 0
                    ? 'Hãy sang tab Danh sách để thêm từ mới trước khi luyện tập.'
                    : 'Bạn có thể bấm ôn lại toàn bộ nhóm hoặc thêm từ mới.'}
                </p>
              </div>
              {customVocabList.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setQueueFilter('all');
                    buildStudyQueue(selectedCategory, 'all');
                  }}
                  className="py-2.5 px-4 rounded-xl bg-indigo-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Ôn lại tất cả từ trong nhóm</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setTab('manage');
                    openAddSingle();
                  }}
                  className="py-2.5 px-4 rounded-xl bg-indigo-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm từ mới ngay</span>
                </button>
              )}
            </div>
          ) : tab === 'en_to_vi' ? (
            <EnToViPracticeView
              item={currentCustomItem}
              allItems={customVocabList}
              progress={customProgressMap[currentCustomItem.id]}
              subMode={enToViSubMode}
              onChangeSubMode={setEnToViSubMode}
              onCompleteReview={async (q) => {
                await reviewCustomVocab(currentCustomItem.id, q);
              }}
              onNext={(q) => {
                advanceStudy(currentCustomItem.id, q);
              }}
            />
          ) : tab === 'flashcard' ? (
            <FlashcardView
              question={currentStudyCard}
              progress={customProgressMap[currentCustomItem.id]}
              onRate={async (q) => {
                await reviewCustomVocab(currentCustomItem.id, q);
                advanceStudy(currentCustomItem.id, q);
              }}
              onToggleBookmark={() => {}}
              onSwitchToSpelling={() => setTab('spelling')}
            />
          ) : (
            <DefinitionSpellingQuestionView
              question={currentStudyCard}
              onAnswer={async (res: QuestionAttemptResult) => {
                await reviewCustomVocab(
                  res.questionId,
                  res.sm2Quality ?? (res.isCorrect ? 5 : 1)
                );
              }}
              onNext={() => {
                const prog = customProgressMap[currentCustomItem.id];
                const wasWrong = prog && prog.repetitions === 0;
                advanceStudy(currentCustomItem.id, wasWrong ? 1 : 5);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};

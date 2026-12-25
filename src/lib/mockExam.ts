import { getPartCatalogByKey } from '../data/exercises';
import {
  AnyQuestion,
  DefinitionSpellingQuestion,
  ExerciseSet,
  FormFillQuestion,
  MockExamHistoryEntry,
  OpenClozeQuestion,
  QuestionAttemptResult,
} from '../types';
import {
  gradeFormFillAnswer,
  gradeMcqAnswer,
  gradeOpenClozeAnswer,
  gradeSpellingAnswer,
} from './grading';

export interface MockExamPartOption {
  key: string;
  label: string;
  group: 'reading_writing' | 'listening';
  defaultMinutes: number;
}

export const MOCK_EXAM_PART_OPTIONS: MockExamPartOption[] = [
  { key: 'p1', label: 'Reading Part 1 – Nối biển báo (5 câu)', group: 'reading_writing', defaultMinutes: 5 },
  { key: 'p2', label: 'Reading Part 2 – Điền từ vào câu (5 câu)', group: 'reading_writing', defaultMinutes: 5 },
  { key: 'p3a', label: 'Reading Part 3a – Hội thoại ngắn (5 câu)', group: 'reading_writing', defaultMinutes: 5 },
  { key: 'p3b', label: 'Reading Part 3b – Hội thoại dài (5 câu)', group: 'reading_writing', defaultMinutes: 6 },
  { key: 'p4', label: 'Reading Part 4 – Đọc hiểu báo chí (7 câu)', group: 'reading_writing', defaultMinutes: 10 },
  { key: 'p5', label: 'Reading Part 5 – Điền từ đoạn văn (8 câu)', group: 'reading_writing', defaultMinutes: 8 },
  { key: 'p6', label: 'Part 6 – Gõ từ theo định nghĩa (5 câu)', group: 'reading_writing', defaultMinutes: 6 },
  { key: 'p7_cloze', label: 'Part 7 – Điền 1 từ vào thư/email (10 câu)', group: 'reading_writing', defaultMinutes: 10 },
  { key: 'p7_form', label: 'Part 7 – Điền biểu mẫu 51–55 (5 câu)', group: 'reading_writing', defaultMinutes: 7 },
  { key: 'l1', label: 'Listening Part 1 – Chọn tranh (5 câu)', group: 'listening', defaultMinutes: 6 },
  { key: 'l2', label: 'Listening Part 2 – Nối A–H (5 câu)', group: 'listening', defaultMinutes: 6 },
  { key: 'l3', label: 'Listening Part 3 – Chọn A/B/C (5 câu)', group: 'listening', defaultMinutes: 6 },
  { key: 'l4', label: 'Listening Part 4 – Điền phiếu hội thoại (5 câu)', group: 'listening', defaultMinutes: 6 },
  { key: 'l5', label: 'Listening Part 5 – Điền phiếu độc thoại (5 câu)', group: 'listening', defaultMinutes: 6 },
];

export interface MockExamSection {
  partKey: string;
  partLabel: string;
  set: ExerciseSet;
}

function pickRandom<T>(arr: T[], rand: () => number = Math.random): T {
  return arr[Math.floor(rand() * arr.length)];
}

function sampleWithoutReplacement<T>(
  arr: T[],
  count: number,
  rand: () => number = Math.random
): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

/**
 * Sinh đề thi thử bằng cách bốc ngẫu nhiên 1 bộ đề từ mỗi Part được người dùng chọn
 * (riêng Part 6 rút ngẫu nhiên 5 từ vựng từ kho 160 từ, giống đề thi thật câu 36–40).
 */
export function generateMockExamSections(
  selectedKeys: string[],
  vocabPool: DefinitionSpellingQuestion[],
  rand: () => number = Math.random
): MockExamSection[] {
  const sections: MockExamSection[] = [];

  for (const key of selectedKeys) {
    if (key === 'p6') {
      const fiveWords = sampleWithoutReplacement(vocabPool, 5, rand).map((w, idx) => ({
        ...w,
        numberLabel: String(36 + idx),
      }));
      sections.push({
        partKey: 'p6',
        partLabel: 'Part 6 • Đoán từ theo định nghĩa',
        set: {
          id: 'mock-p6-set',
          part: 6,
          title: 'Part 6 – Đoán 5 từ theo định nghĩa & chữ cái đầu',
          instruction_vi:
            'Đọc định nghĩa và gõ từ đúng chính tả bắt đầu bằng chữ cái gợi ý.',
          topic: 'vocab',
          source_page: 23,
          questions: fiveWords,
        },
      });
      continue;
    }

    const catalog = getPartCatalogByKey(key);
    if (!catalog || catalog.sets.length === 0) continue;
    const chosenSet = pickRandom(catalog.sets, rand);
    sections.push({
      partKey: key,
      partLabel: catalog.badge,
      set: chosenSet,
    });
  }

  return sections;
}

/**
 * Chấm điểm 1 câu bất kỳ trong đề thi thử từ câu trả lời nháp (`draft`).
 */
export function gradeSingleExamQuestion(
  q: AnyQuestion,
  rawDraft: string | undefined
): QuestionAttemptResult {
  const draft = (rawDraft ?? '').trim();

  if (q.type === 'definition_spelling') {
    const defQ = q as DefinitionSpellingQuestion;
    const res = gradeSpellingAnswer(draft, defQ.answer, defQ.hint, false);
    return {
      questionId: q.id,
      userAnswer: draft,
      isCorrect: res.isCorrect && !res.isMinorTypo, // Khi đi thi thử tính chính tả chuẩn xác
      isMinorTypo: res.isMinorTypo,
      warningMessage: res.warningMessage,
    };
  }

  if (q.type === 'open_cloze') {
    const oc = q as OpenClozeQuestion;
    const res = gradeOpenClozeAnswer(draft, oc.answer);
    return {
      questionId: q.id,
      userAnswer: draft,
      isCorrect: res.isCorrect,
      warningMessage: res.warningMessage,
    };
  }

  if (q.type === 'form_fill' || q.type === 'listening_gap_fill') {
    const ff = q as FormFillQuestion;
    const res = gradeFormFillAnswer(draft, ff.answer, ff.prefixUnit, ff.suffixUnit);
    return {
      questionId: q.id,
      userAnswer: draft,
      isCorrect: res.isCorrect,
    };
  }

  // Các dạng chọn mã đáp án A..H (MCQ & Matching)
  const expected = Array.isArray(q.answer) ? q.answer[0] : q.answer;
  const isCorrect = Boolean(draft) && gradeMcqAnswer(draft, expected);
  return {
    questionId: q.id,
    userAnswer: draft,
    isCorrect,
  };
}

/**
 * Chấm toàn bộ bài thi thử sau khi bấm Nộp bài hoặc hết giờ.
 */
export function gradeMockExamPaper(
  sections: MockExamSection[],
  drafts: Record<string, string>,
  durationLimitSeconds: number,
  elapsedSeconds: number
): {
  summary: MockExamHistoryEntry;
  gradedMap: Record<string, QuestionAttemptResult>;
} {
  const gradedMap: Record<string, QuestionAttemptResult> = {};
  const partBreakdown: MockExamHistoryEntry['partBreakdown'] = [];
  let totalQuestions = 0;
  let correctCount = 0;

  for (const sec of sections) {
    let secCorrect = 0;
    for (const q of sec.set.questions) {
      const attempt = gradeSingleExamQuestion(q, drafts[q.id]);
      gradedMap[q.id] = attempt;
      totalQuestions++;
      if (attempt.isCorrect) {
        correctCount++;
        secCorrect++;
      }
    }
    partBreakdown.push({
      partLabel: sec.partLabel,
      correct: secCorrect,
      total: sec.set.questions.length,
    });
  }

  const accuracyPercent =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    summary: {
      id: `exam-${Date.now()}`,
      createdAt: new Date().toISOString(),
      selectedPartKeys: sections.map((s) => s.partKey),
      durationLimitSeconds,
      elapsedSeconds,
      totalQuestions,
      correctCount,
      accuracyPercent,
      partBreakdown,
    },
    gradedMap,
  };
}

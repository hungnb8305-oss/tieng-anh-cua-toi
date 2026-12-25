export type QuestionType =
  | 'definition_spelling'
  | 'mcq_gap'
  | 'mcq_response'
  | 'matching'
  | 'dialogue_match'
  | 'true_false_ns'
  | 'who_mcq'
  | 'open_cloze'
  | 'form_fill'
  | 'writing'
  | 'listening_picture_mcq'
  | 'listening_matching'
  | 'listening_mcq'
  | 'listening_gap_fill'
  | 'speaking_card';

export type VocabTopic =
  | 'travel'
  | 'family'
  | 'food'
  | 'clothes'
  | 'places'
  | 'body'
  | 'weather'
  | 'shopping'
  | 'people_jobs';

export const TOPIC_LABELS_VI: Record<VocabTopic, string> = {
  travel: 'Du lịch & Di chuyển',
  places: 'Địa điểm & Công trình',
  body: 'Cơ thể & Cảm giác',
  family: 'Gia đình',
  food: 'Đồ ăn & Thức uống',
  clothes: 'Trang phục & Phụ kiện',
  people_jobs: 'Con người & Nghề nghiệp',
  weather: 'Thời tiết & Thiên nhiên',
  shopping: 'Mua sắm & Đời sống',
};

export interface QuestionOption {
  id: string;
  text: string;
  imagePlaceholder?: string;
  visualHintVi?: string;
}

export interface QuestionBase {
  id: string;
  type: QuestionType;
  part: number;
  topic: VocabTopic | string;
  numberLabel?: string;
  prompt: string;
  options?: QuestionOption[];
  answer: string | string[];
  explanation_vi: string;
  source_page: number;
  verified: boolean;
  review_note?: string;
}

export interface DefinitionSpellingQuestion extends QuestionBase {
  type: 'definition_spelling';
  part: 6;
  topic: VocabTopic;
  hint: string;
  length: number;
  answer: string;
  answer_pronunciation_vi?: string;
  meaning_vi: string;
  example: string;
  example_pronunciation_vi?: string;
  example_vi?: string;
  prompt_pronunciation_vi?: string;
  prompt_vi?: string;
  alt_prompts?: string[];
  merged_from_numbers?: number[];
}

export interface McqQuestion extends QuestionBase {
  type:
    | 'mcq_gap'
    | 'mcq_response'
    | 'true_false_ns'
    | 'who_mcq'
    | 'listening_picture_mcq'
    | 'listening_mcq';
  options: QuestionOption[];
  answer: string;
  questionImageFile?: string;
}

export interface MatchingQuestion extends QuestionBase {
  type: 'matching' | 'dialogue_match' | 'listening_matching';
  options: QuestionOption[];
  answer: string;
}

export interface OpenClozeQuestion extends QuestionBase {
  type: 'open_cloze';
  part: 7;
  answer: string | string[];
}

export interface FormFillQuestion extends QuestionBase {
  type: 'form_fill' | 'listening_gap_fill';
  part: number;
  fieldLabel: string;
  prefixUnit?: string;
  suffixUnit?: string;
  answer: string[];
}

export interface SpeakingCueItem {
  cue: string;
  modelQuestion: string;
  modelAnswer: string;
  meaning_vi: string;
}

export interface SpeakingCardQuestion extends QuestionBase {
  type: 'speaking_card';
  part: number;
  posterTitle: string;
  posterLines: string[];
  posterImageNote?: string;
  cues: SpeakingCueItem[];
}

export interface WritingRubricResult {
  source: 'claude_api' | 'local_fallback';
  wordCount: number;
  contentScore: number;   // 0..5 (Đủ 3 ý yêu cầu)
  languageScore: number;  // 0..5 (Ngữ pháp & Từ vựng A2)
  lengthScore: number;    // 0..5 (Độ dài chuẩn 25–35 từ)
  totalScore: number;     // 0..15
  contentFeedbackVi: string;
  languageFeedbackVi: string;
  lengthFeedbackVi: string;
  overallCommentVi: string;
  correctedText: string;
}

export interface WritingQuestion extends QuestionBase {
  type: 'writing';
  part: 9;
  format: 'note' | 'email' | 'postcard';
  recipientName?: string;
  stimulusTitle?: string;
  stimulusText?: string;
  requiredPoints: [string, string, string] | string[];
  minWords: number; // 25
  maxWords: number; // 35
  sampleAnswer: string;
}

export type AnyQuestion =
  | DefinitionSpellingQuestion
  | McqQuestion
  | MatchingQuestion
  | OpenClozeQuestion
  | FormFillQuestion
  | SpeakingCardQuestion
  | WritingQuestion
  | QuestionBase;

export interface SourceDocumentCard {
  kind: 'notice' | 'email' | 'letter' | 'note' | 'schedule';
  title?: string;
  from?: string;
  to?: string;
  date?: string;
  lines: string[];
  imageNote?: string;
}

export interface FormStructureMeta {
  formTitle: string;
  prefilledRows?: Array<{ label: string; value: string }>;
}

export interface AudioTrackMeta {
  trackLabel: string;
  fileName: string;
  hasHandwrittenTrack: boolean;
  contextVi?: string;
}

export interface ExerciseSet {
  id: string;
  part: number;
  partSubType?:
    | '3a'
    | '3b'
    | '7_cloze'
    | '7_form'
    | 'L1'
    | 'L2'
    | 'L3'
    | 'L4'
    | 'L5'
    | 'speaking'
    | 'writing';
  title: string;
  instruction_vi: string;
  topic: string;
  source_page: number;
  audioTrack?: AudioTrackMeta;
  imageRequirementNote?: string;
  example?: {
    prompt: string;
    answerText: string;
  };
  sharedNotices?: QuestionOption[];
  passage?: {
    title?: string;
    headerMeta?: {
      from?: string;
      to?: string;
    };
    paragraphs: string[];
  };
  sourceDocs?: SourceDocumentCard[];
  formMeta?: FormStructureMeta;
  questions: AnyQuestion[];
}

export interface QuestionRendererProps<T extends QuestionBase = QuestionBase> {
  question: T;
  onAnswer: (result: QuestionAttemptResult) => void;
  disabled?: boolean;
  showExplanation?: boolean;
  savedAttempt?: QuestionAttemptResult;
  usedOptionIds?: string[];
  /** Chế độ thi thử: cho phép chọn/sửa đáp án nhưng chưa chấm/hiện giải thích cho tới khi nộp bài */
  examMode?: boolean;
  draftAnswer?: string;
  onDraftChange?: (questionId: string, draftValue: string) => void;
}

export interface QuestionAttemptResult {
  questionId: string;
  userAnswer: string;
  isCorrect: boolean;
  isMinorTypo?: boolean;
  warningMessage?: string;
  sm2Quality?: 0 | 1 | 2 | 3 | 4 | 5;
  writingEvaluation?: WritingRubricResult;
}

export interface ExerciseSetProgress {
  setId: string;
  part: number;
  totalQuestions: number;
  correctCount: number;
  bestCorrectCount: number;
  attemptsCount: number;
  lastAttemptAt: string;
  answers: Record<string, QuestionAttemptResult>;
}

export interface MockExamHistoryEntry {
  id: string;
  createdAt: string;
  selectedPartKeys: string[];
  durationLimitSeconds: number;
  elapsedSeconds: number;
  totalQuestions: number;
  correctCount: number;
  accuracyPercent: number;
  partBreakdown: Array<{
    partLabel: string;
    correct: number;
    total: number;
  }>;
}

export interface WordProgress {
  wordId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: string;
  lastReviewedAt: string;
  rightCount: number;
  wrongCount: number;
  isBookmarked: boolean;
}

/**
 * Thẻ từ do người dùng tự thêm trong phần riêng "Từ vựng cập nhật" (tách biệt hoàn toàn với Part 6).
 */
export interface CustomVocabItem {
  id: string;
  orderIndex?: number;       // Thứ tự học (1..200)
  word: string;              // Từ hoặc cụm từ tiếng Anh
  pos?: string;              // Từ loại: đại từ, động từ, danh từ, tính từ...
  pronunciationHint?: string;// Cách đọc gợi ý: /ai/, /diu/...
  meaning_vi: string;        // Nghĩa tiếng Việt
  definition_en?: string;    // Định nghĩa tiếng Anh (tùy chọn)
  example?: string;          // Câu ví dụ ngắn (Anh – Việt)
  category: string;          // Nhóm / Lịch học (vd: "Ngày 1 • Sáng")
  note?: string;             // Ghi chú cá nhân
  createdAt: string;
  updatedAt: string;
  isFromStaticFile?: boolean;
}

export interface DailyStudyRecord {
  date: string;
  reviewedCount: number;
  correctCount: number;
}

export interface PartScoreSummary {
  part: number;
  completedSets: number;
  totalSets?: number;
  attempts: number;
  totalQuestions: number;
  correctAnswers: number;
  bestAccuracy: number;
  lastAttemptAt: string;
}

export interface UserStats {
  streakDays: number;
  longestStreak: number;
  lastStudyDate: string | null;
  dailyHistory: DailyStudyRecord[];
  partScores: Record<string, PartScoreSummary>;
  mockExamHistory?: MockExamHistoryEntry[];
}

export interface DataChangelogEntry {
  id: string;
  change_type:
    | 'duplicate_merged'
    | 'typo_fixed'
    | 'underscore_count_fixed'
    | 'ambiguity_note';
  word: string;
  pdf_question_numbers: number[];
  source_pages: number[];
  original_text: string;
  updated_text: string;
  reason_vi: string;
}

import p1Data from './reading_p1.json';
import p2Data from './reading_p2.json';
import p3aData from './reading_p3a.json';
import p3bData from './reading_p3b.json';
import p4Data from './reading_p4.json';
import p5Data from './reading_p5.json';
import p7ClozeData from './reading_p7_cloze.json';
import p7FormData from './reading_p7_form.json';
import l1Data from './listening_p1.json';
import l2Data from './listening_p2.json';
import l3Data from './listening_p3.json';
import l4Data from './listening_p4.json';
import l5Data from './listening_p5.json';
import speakingData from './speaking_cards.json';
import writingData from './writing_prompts.json';
import { ExerciseSet } from '../types';

export type PracticePartKey =
  | 'p1'
  | 'p2'
  | 'p3a'
  | 'p3b'
  | 'p4'
  | 'p5'
  | 'p7_cloze'
  | 'p7_form'
  | 'writing'
  | 'l1'
  | 'l2'
  | 'l3'
  | 'l4'
  | 'l5'
  | 'speaking';

export type SkillGroup = 'reading_writing' | 'writing' | 'listening' | 'speaking';

export interface PracticePartCatalogItem {
  key: PracticePartKey;
  skillGroup: SkillGroup;
  partNumber: number;
  badge: string;
  title: string;
  subtitle: string;
  sets: ExerciseSet[];
}

export const PRACTICE_PARTS_CATALOG: PracticePartCatalogItem[] = [
  {
    key: 'p1',
    skillGroup: 'reading_writing',
    partNumber: 1,
    badge: 'Reading Part 1',
    title: 'Nối câu với biển báo / thông báo (A–H)',
    subtitle: '13 Notice • 65 câu nhận diện biển báo, quảng cáo ngắn thực tế',
    sets: p1Data as unknown as ExerciseSet[],
  },
  {
    key: 'p2',
    skillGroup: 'reading_writing',
    partNumber: 2,
    badge: 'Reading Part 2',
    title: 'Chọn từ điền vào câu (A/B/C)',
    subtitle: '11 bài Test • 56 câu từ vựng theo ngữ cảnh câu đơn',
    sets: p2Data as unknown as ExerciseSet[],
  },
  {
    key: 'p3a',
    skillGroup: 'reading_writing',
    partNumber: 3,
    badge: 'Reading Part 3a',
    title: 'Chọn câu đáp lại hội thoại ngắn (A/B/C)',
    subtitle: '14 bài Test • 70 tình huống giao tiếp ngắn hằng ngày',
    sets: p3aData as unknown as ExerciseSet[],
  },
  {
    key: 'p3b',
    skillGroup: 'reading_writing',
    partNumber: 3,
    badge: 'Reading Part 3b',
    title: 'Hoàn thành đoạn hội thoại dài (A–H)',
    subtitle: '8 đoạn hội thoại • 40 câu ghép lời thoại theo mạch giao tiếp',
    sets: p3bData as unknown as ExerciseSet[],
  },
  {
    key: 'p4',
    skillGroup: 'reading_writing',
    partNumber: 4,
    badge: 'Reading Part 4',
    title: "Đọc hiểu Right / Wrong / Doesn't say & Chọn người",
    subtitle: '4 bài báo • 28 câu đọc hiểu chi tiết & đối chiếu thông tin',
    sets: p4Data as unknown as ExerciseSet[],
  },
  {
    key: 'p5',
    skillGroup: 'reading_writing',
    partNumber: 5,
    badge: 'Reading Part 5',
    title: 'Điền từ ngữ pháp vào bài đọc (A/B/C)',
    subtitle: '8 bài văn • 64 câu ngữ pháp, giới từ, liên từ, so sánh',
    sets: p5Data as unknown as ExerciseSet[],
  },
  {
    key: 'p7_cloze',
    skillGroup: 'reading_writing',
    partNumber: 7,
    badge: 'Part 7 • Open Cloze',
    title: 'Tự điền 1 từ vào thư / email (Câu 41–50)',
    subtitle: '12 bức thư • 120 chỗ trống rèn phản xạ ngữ pháp tổng hợp',
    sets: p7ClozeData as unknown as ExerciseSet[],
  },
  {
    key: 'p7_form',
    skillGroup: 'reading_writing',
    partNumber: 7,
    badge: 'Part 7 • Điền Form',
    title: 'Đọc thư + quảng cáo điền biểu mẫu (Câu 51–55)',
    subtitle: '20 bộ hồ sơ • 100 câu trích xuất ngày giờ, giá vé, địa điểm',
    sets: p7FormData as unknown as ExerciseSet[],
  },
  {
    key: 'writing',
    skillGroup: 'writing',
    partNumber: 9,
    badge: 'Writing (25–35 từ)',
    title: 'Viết Note / Email / Postcard ngắn chấm AI',
    subtitle: '22 đề viết (trang 39–40) • Bộ đếm từ & chấm 3 tiêu chí qua Claude API Proxy',
    sets: writingData as unknown as ExerciseSet[],
  },
  {
    key: 'l1',
    skillGroup: 'listening',
    partNumber: 1,
    badge: 'Listening Part 1',
    title: 'Nghe hội thoại ngắn chọn tranh (A/B/C)',
    subtitle: '5 Track (Track 6, 12, 43, 45, 48) • 25 câu mô tả tranh trực quan',
    sets: l1Data as unknown as ExerciseSet[],
  },
  {
    key: 'l2',
    skillGroup: 'listening',
    partNumber: 2,
    badge: 'Listening Part 2',
    title: 'Nghe hội thoại nối thông tin (A–H)',
    subtitle: '6 Track (Track 9, 13, 40, 44, 46, 49) • 30 câu ghép cặp chủ đề',
    sets: l2Data as unknown as ExerciseSet[],
  },
  {
    key: 'l3',
    skillGroup: 'listening',
    partNumber: 3,
    badge: 'Listening Part 3',
    title: 'Nghe hội thoại chọn đáp án (A/B/C)',
    subtitle: '4 Track (Track 4, 7, 41, 47) • 20 câu hỏi chi tiết',
    sets: l3Data as unknown as ExerciseSet[],
  },
  {
    key: 'l4',
    skillGroup: 'listening',
    partNumber: 4,
    badge: 'Listening Part 4',
    title: 'Nghe hội thoại điền phiếu thông tin (Câu 16–20)',
    subtitle: '4 đề (Track 2, Track 8 & Extra 1–2) • 20 câu bắt số liệu & tên riêng',
    sets: l4Data as unknown as ExerciseSet[],
  },
  {
    key: 'l5',
    skillGroup: 'listening',
    partNumber: 5,
    badge: 'Listening Part 5',
    title: 'Nghe độc thoại điền thông tin (Câu 21–25)',
    subtitle: '8 đề (Track 3, 5, 11, 16 & Extra) • 40 câu ghi chú thông báo',
    sets: l5Data as unknown as ExerciseSet[],
  },
  {
    key: 'speaking',
    skillGroup: 'speaking',
    partNumber: 8,
    badge: 'Speaking Part 2',
    title: 'Thẻ hỏi – đáp theo cặp (Poster & 5 Gợi ý)',
    subtitle: '22 bộ thẻ (trang 51–55) • 110 câu hỏi & trả lời mẫu có phát âm en-GB',
    sets: speakingData as unknown as ExerciseSet[],
  },
];

export const ALL_EXERCISE_SETS: ExerciseSet[] = PRACTICE_PARTS_CATALOG.flatMap(
  (item) => item.sets
);

export function getPartCatalogByKey(
  key: string | undefined
): PracticePartCatalogItem | undefined {
  return PRACTICE_PARTS_CATALOG.find((item) => item.key === key);
}

export function getExerciseSetById(setId: string | undefined): ExerciseSet | undefined {
  return ALL_EXERCISE_SETS.find((s) => s.id === setId);
}

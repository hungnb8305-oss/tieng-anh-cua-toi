import { describe, expect, it } from 'vitest';
import {
  damerauLevenshteinDistance,
  gradeFormFillAnswer,
  gradeMcqAnswer,
  gradeOpenClozeAnswer,
  gradeSpellingAnswer,
} from '../src/lib/grading';
import vocabData from '../src/data/part6_vocab.json';
import { ALL_EXERCISE_SETS, PRACTICE_PARTS_CATALOG } from '../src/data/exercises';
import {
  FormFillQuestion,
  MatchingQuestion,
  McqQuestion,
  OpenClozeQuestion,
  SpeakingCardQuestion,
} from '../src/types';

describe('Logic chấm điểm Gõ từ Part 6 & Toàn vẹn dữ liệu 231 câu', () => {
  it('chấm đúng không phân biệt chữ hoa / chữ thường và khoảng trắng thừa', () => {
    const res = gradeSpellingAnswer('  PASSPORT ', 'passport', 'p');
    expect(res.isCorrect).toBe(true);
    expect(res.isMinorTypo).toBe(false);
    expect(res.sm2Quality).toBe(5);
  });

  it('hỗ trợ từ ghép có khoảng trắng (ice cream) và dấu gạch ngang (T-shirt)', () => {
    expect(gradeSpellingAnswer('icecream', 'ice cream', 'i').isCorrect).toBe(true);
    expect(gradeSpellingAnswer('ice cream', 'ice cream', 'i').isCorrect).toBe(true);
    expect(gradeSpellingAnswer('tshirt', 'T-shirt', 'T-').isCorrect).toBe(true);
    expect(gradeSpellingAnswer('T-shirt', 'T-shirt', 'T-').isCorrect).toBe(true);
  });

  it('giảm nhẹ điểm SM-2 xuống 4 khi học viên dùng gợi ý thêm chữ cái', () => {
    const res = gradeSpellingAnswer('passport', 'passport', 'p', true);
    expect(res.isCorrect).toBe(true);
    expect(res.sm2Quality).toBe(4);
  });

  it('chấp nhận lỗi gõ nhỏ 1 ký tự kèm cảnh báo rõ ràng', () => {
    const missingLetter = gradeSpellingAnswer('pasport', 'passport', 'p');
    expect(missingLetter.isCorrect).toBe(true);
    expect(missingLetter.isMinorTypo).toBe(true);
    expect(missingLetter.sm2Quality).toBe(3);
    expect(missingLetter.warningMessage).toContain('passport');

    const transposed = gradeSpellingAnswer('recpetion', 'reception', 'r');
    expect(damerauLevenshteinDistance('recpetion', 'reception')).toBe(1);
    expect(transposed.isCorrect).toBe(true);
    expect(transposed.isMinorTypo).toBe(true);
    expect(transposed.sm2Quality).toBe(3);
  });

  it('từ chối đáp án nếu sai chữ cái đầu gợi ý hoặc sai từ 2 ký tự trở lên', () => {
    expect(gradeSpellingAnswer('bassport', 'passport', 'p').isCorrect).toBe(false);
    expect(gradeSpellingAnswer('pasprot', 'passport', 'p').isCorrect).toBe(false);
  });

  it('toàn bộ 160 thẻ từ gộp đủ không sót câu nào từ câu 1..231 của Part 6', () => {
    expect(vocabData.length).toBe(160);
    const coveredPdfNumbers = new Set<number>();

    for (const item of vocabData) {
      expect(item.type).toBe('definition_spelling');
      expect(item.part).toBe(6);
      expect(item.answer.replace(/\s+/g, '').length).toBe(item.length);
      expect(item.answer.toLowerCase().startsWith(item.hint.toLowerCase())).toBe(true);
      expect(item.verified).toBe(false);
      expect(item.meaning_vi.length).toBeGreaterThan(0);
      expect(item.example.length).toBeGreaterThan(0);
      for (const n of item.merged_from_numbers) {
        coveredPdfNumbers.add(n);
      }
    }

    expect(coveredPdfNumbers.size).toBe(231);
  });
});

describe('Logic chấm điểm & Toàn vẹn dữ liệu Giai đoạn 2, 3 & 4 (Reading, Listening, Speaking)', () => {
  it('chấm đúng trắc nghiệm & matching A..H không phân biệt hoa thường', () => {
    expect(gradeMcqAnswer('b', 'B')).toBe(true);
    expect(gradeMcqAnswer('h', 'H')).toBe(true);
    expect(gradeMcqAnswer('A', 'C')).toBe(false);
  });

  it('chấm đúng Open Cloze Part 7 (1 từ đơn, cảnh báo nếu gõ >= 2 từ)', () => {
    expect(gradeOpenClozeAnswer('  Very ', ['very', 'so']).isCorrect).toBe(true);
    expect(gradeOpenClozeAnswer('SO', ['very', 'so']).isCorrect).toBe(true);

    const multiWords = gradeOpenClozeAnswer('a lot', 'lot');
    expect(multiWords.isCorrect).toBe(false);
    expect(multiWords.warningMessage).toContain('ĐÚNG 1 TỪ');

    expect(gradeOpenClozeAnswer('then', 'than').isCorrect).toBe(false);
  });

  it('chấm linh hoạt Điền Form & Listening Gap Fill (giá tiền £, giờ, dấu trọng âm, số/chữ)', () => {
    expect(gradeFormFillAnswer('3.50', ['3.50', '£3.50'], '£').isCorrect).toBe(true);
    expect(gradeFormFillAnswer('£3.50', ['3.50', '£3.50'], '£').isCorrect).toBe(true);
    expect(
      gradeFormFillAnswer('8:45 pm', ['8.45', '8:45'], undefined, 'p.m.').isCorrect
    ).toBe(true);
    expect(
      gradeFormFillAnswer('70p', ['70', '70p'], undefined, 'pence').isCorrect
    ).toBe(true);
    expect(gradeFormFillAnswer('cafe opposite', ['café opposite']).isCorrect).toBe(true);
    expect(gradeFormFillAnswer('fourteen', ['14', 'fourteen']).isCorrect).toBe(true);
  });

  it('toàn bộ 161 bộ đề Reading, Writing, Listening & Speaking hợp lệ 100%', () => {
    expect(PRACTICE_PARTS_CATALOG.length).toBe(15);
    expect(ALL_EXERCISE_SETS.length).toBe(161);

    let totalQuestionRecords = 0;
    let listeningSetsCount = 0;
    let speakingSetsCount = 0;
    let writingSetsCount = 0;

    for (const set of ALL_EXERCISE_SETS) {
      expect(set.questions.length).toBeGreaterThan(0);
      const matchingAnswersInSet = new Set<string>();

      if (set.partSubType?.startsWith('L')) {
        listeningSetsCount++;
        expect(set.audioTrack).toBeDefined();
        expect(set.audioTrack?.fileName.endsWith('.mp3')).toBe(true);
      }

      if (set.partSubType === 'speaking') {
        speakingSetsCount++;
      }

      if (set.partSubType === 'writing') {
        writingSetsCount++;
      }

      for (const q of set.questions) {
        totalQuestionRecords++;
        expect(q.verified).toBe(false);
        expect(q.explanation_vi.length).toBeGreaterThan(5);

        if (q.type === 'open_cloze') {
          const oc = q as OpenClozeQuestion;
          const list = Array.isArray(oc.answer) ? oc.answer : [oc.answer];
          expect(list.length).toBeGreaterThan(0);
          for (const ans of list) {
            expect(ans.trim().includes(' ')).toBe(false);
          }
        } else if (q.type === 'form_fill' || q.type === 'listening_gap_fill') {
          const ff = q as FormFillQuestion;
          expect(Array.isArray(ff.answer)).toBe(true);
          expect(ff.answer.length).toBeGreaterThan(0);
          expect(ff.fieldLabel.length).toBeGreaterThan(0);
        } else if (
          q.type === 'matching' ||
          q.type === 'dialogue_match' ||
          q.type === 'listening_matching'
        ) {
          const mq = q as MatchingQuestion;
          expect(mq.options.length).toBeGreaterThanOrEqual(7);
          const validIds = mq.options.map((o) => o.id);
          expect(validIds).toContain(mq.answer);
          expect(matchingAnswersInSet.has(mq.answer)).toBe(false);
          matchingAnswersInSet.add(mq.answer);
        } else if (q.type === 'speaking_card') {
          const sc = q as SpeakingCardQuestion;
          expect(sc.cues.length).toBe(5);
          for (const c of sc.cues) {
            expect(c.modelQuestion.length).toBeGreaterThan(5);
            expect(c.modelAnswer.length).toBeGreaterThan(3);
          }
        } else if (q.type === 'writing') {
          expect(typeof q.answer).toBe('string');
        } else {
          const mcq = q as McqQuestion;
          expect(mcq.options.length).toBe(3);
          const validIds = mcq.options.map((o) => o.id);
          expect(validIds).toContain(mcq.answer);
        }
      }
    }

    expect(listeningSetsCount).toBe(27);
    expect(speakingSetsCount).toBe(22);
    expect(writingSetsCount).toBe(22);
    expect(totalQuestionRecords).toBe(722);
  });
});

import { describe, expect, it } from 'vitest';
import speaking15Data from '../src/data/speaking_15_1.json';
import { evaluateSpokenSentence } from '../src/lib/speakingEval';

describe('Tính năng "Nói" — Đúng 10 chủ đề 15.1 & Câu hỏi A2 thường gặp', () => {
  it('chỉ giữ đúng 10 chủ đề của 15.1, mỗi chủ đề có câu gốc 15.1 + câu hỏi A2 thường gặp (tổng 54 câu)', () => {
    expect(speaking15Data.length).toBe(10);
    expect(speaking15Data[0].titleEn).toBe('Name');
    expect(speaking15Data[9].titleEn).toBe('Free Time');

    let totalSentences = 0;
    let core151 = 0;
    let extraA2 = 0;

    for (const topic of speaking15Data) {
      expect(topic.topicNumber).toBeGreaterThanOrEqual(1);
      expect(topic.topicNumber).toBeLessThanOrEqual(10);
      expect(topic.sentences.length).toBeGreaterThanOrEqual(4);
      for (const s of topic.sentences) {
        totalSentences++;
        if (s.sourceTag === '15.1') core151++;
        if (s.sourceTag === 'A2 mở rộng') extraA2++;
        expect(s.examinerQuestion.length).toBeGreaterThan(3);
        expect(s.english.length).toBeGreaterThan(5);
        expect(s.pronunciationVi.startsWith('/')).toBe(true);
        expect(s.meaningVi.length).toBeGreaterThan(3);
      }
    }

    expect(totalSentences).toBe(54);
    expect(core151).toBe(24);
    expect(extraA2).toBe(30);
  });

  it('chấm khớp chính xác khi người học đọc số bằng chữ ("2006", "20", "4") và biến thể Anh-Anh/Anh-Mỹ', () => {
    const target = 'I was born in 2006, so I am 20 years old now.';
    const spoken = 'I was born in two thousand and six so I am twenty years old now';
    const res = evaluateSpokenSentence(target, spoken);
    expect(res.passed).toBe(true);
    expect(res.accuracyPercent).toBeGreaterThanOrEqual(90);

    const subjTarget = 'My favorite subject is Math. There are 50 students in my class.';
    const subjSpoken = 'my favourite subject is maths there are fifty students in my class';
    const res2 = evaluateSpokenSentence(subjTarget, subjSpoken);
    expect(res2.passed).toBe(true);
    expect(res2.accuracyPercent).toBe(100);
  });

  it('chấm đúng câu đánh vần tên "H-U-N-G" và phát hiện từ bị đọc thiếu', () => {
    const spellTarget = 'Yes, I can. It is H-U-N-G.';
    expect(evaluateSpokenSentence(spellTarget, 'yes I can it is h u n g').accuracyPercent).toBe(
      100
    );
    expect(evaluateSpokenSentence(spellTarget, 'yes I can it is hung').accuracyPercent).toBe(
      100
    );

    const partial = evaluateSpokenSentence(
      'In my free time I often listen to music because it helps me relax.',
      'in my free time I listen to music'
    );
    expect(partial.accuracyPercent).toBeLessThan(75);
    expect(partial.passed).toBe(false);
    expect(partial.words.some((w) => w.status === 'missed')).toBe(true);
  });
});

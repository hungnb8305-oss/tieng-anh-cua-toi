import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildLocalFallbackEvaluation,
  countWords,
  evaluateWordLength,
} from '../src/lib/writing';
import {
  generateMockExamSections,
  gradeMockExamPaper,
} from '../src/lib/mockExam';
import vocabData from '../src/data/part6_vocab.json';
import writingData from '../src/data/writing_prompts.json';
import { DefinitionSpellingQuestion, WritingQuestion } from '../src/types';

describe('Giai đoạn 5 – Writing 25–35 từ, Bảo mật API Key & Thi thử bấm giờ', () => {
  it('đếm số từ và chấm khung độ dài 25–35 từ chính xác', () => {
    expect(countWords('   ')).toBe(0);
    expect(countWords('Hi Eric, thank you for cooking tonight!')).toBe(7);

    const sample29Words =
      'Dear Richard, I am coming to England next Friday morning. I would like to stay for one week. While I am there, I really want to visit London museums.';
    const wc = countWords(sample29Words);
    expect(wc).toBeGreaterThanOrEqual(25);
    expect(wc).toBeLessThanOrEqual(35);

    const evalRes = evaluateWordLength(wc, 25, 35);
    expect(evalRes.status).toBe('optimal');
    expect(evalRes.score5).toBe(5);

    expect(evaluateWordLength(12, 25, 35).status).toBe('too_short');
    expect(evaluateWordLength(48, 25, 35).status).toBe('too_long');
  });

  it('toàn bộ 22 đề Writing có đủ 3 ý bắt buộc và bài mẫu chuẩn trong khung ~25–36 từ', () => {
    expect(writingData.length).toBe(22);
    for (const set of writingData) {
      const q = set.questions[0] as unknown as WritingQuestion;
      expect(q.requiredPoints.length).toBe(3);
      const sampleWc = countWords(q.sampleAnswer);
      expect(sampleWc).toBeGreaterThanOrEqual(24);
      expect(sampleWc).toBeLessThanOrEqual(37);

      const localGrade = buildLocalFallbackEvaluation(q.sampleAnswer, q);
      expect(localGrade.totalScore).toBeGreaterThanOrEqual(11);
    }
  });

  it('KHÔNG có bất kỳ file frontend nào trong src/ chứa ANTHROPIC_API_KEY', () => {
    function scanDir(dir: string): string[] {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      const files: string[] = [];
      for (const e of entries) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) files.push(...scanDir(full));
        else if (/\.(ts|tsx|js|jsx)$/.test(e.name)) files.push(full);
      }
      return files;
    }

    const srcFiles = scanDir(path.resolve(__dirname, '../src'));
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      // Không được đọc import.meta.env.VITE_ANTHROPIC_API_KEY hay chứa chuỗi sk-ant-
      expect(content).not.toContain('VITE_ANTHROPIC');
      expect(content).not.toContain('sk-ant-');
    }
  });

  it('tạo đề Thi thử Reading & Writing tiêu chuẩn đủ 55–56 câu và chấm điểm chính xác', () => {
    const standardKeys = [
      'p1',
      'p2',
      'p3a',
      'p3b',
      'p4',
      'p5',
      'p6',
      'p7_cloze',
      'p7_form',
    ];
    const sections = generateMockExamSections(
      standardKeys,
      vocabData as unknown as DefinitionSpellingQuestion[],
      () => 0 // deterministic first set
    );

    expect(sections.length).toBe(9);
    const totalQ = sections.reduce((s, sec) => s + sec.set.questions.length, 0);
    // Test 01 P2 có 5 câu -> 5+5+5+5+7+8+5+10+5 = 55 câu chuẩn!
    expect(totalQ).toBe(55);

    // Giả lập điền đúng toàn bộ đáp án của cả 55 câu
    const perfectDrafts: Record<string, string> = {};
    for (const sec of sections) {
      for (const q of sec.set.questions) {
        perfectDrafts[q.id] = Array.isArray(q.answer) ? q.answer[0] : q.answer;
      }
    }

    const { summary } = gradeMockExamPaper(sections, perfectDrafts, 3600, 1800);
    expect(summary.totalQuestions).toBe(55);
    expect(summary.correctCount).toBe(55);
    expect(summary.accuracyPercent).toBe(100);
  });
});

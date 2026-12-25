import {
  CustomVocabItem,
  DefinitionSpellingQuestion,
} from '../types';

export interface CustomVocabInput {
  id?: string;
  orderIndex?: number;
  word: string;
  pos?: string;
  pronunciationHint?: string;
  meaning_vi: string;
  definition_en?: string;
  example?: string;
  category?: string;
  note?: string;
}

export function createCustomVocabItem(
  input: CustomVocabInput,
  now: Date = new Date()
): CustomVocabItem {
  const iso = now.toISOString();
  const cleanWord = input.word.trim().replace(/\s+/g, ' ');
  const randomSuffix = Math.random().toString(36).slice(2, 7);

  return {
    id: input.id ?? `cv-${now.getTime()}-${randomSuffix}`,
    ...(input.orderIndex !== undefined ? { orderIndex: input.orderIndex } : {}),
    word: cleanWord,
    ...(input.pos?.trim() ? { pos: input.pos.trim() } : {}),
    ...(input.pronunciationHint?.trim()
      ? { pronunciationHint: input.pronunciationHint.trim() }
      : {}),
    meaning_vi: input.meaning_vi.trim(),
    ...(input.definition_en?.trim()
      ? { definition_en: input.definition_en.trim() }
      : {}),
    ...(input.example?.trim() ? { example: input.example.trim() } : {}),
    category: input.category?.trim() || 'Chung',
    ...(input.note?.trim() ? { note: input.note.trim() } : {}),
    createdAt: iso,
    updatedAt: iso,
  };
}

function parseCsvRow(line: string): string[] {
  const cols: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cols.push(current.trim());
  return cols;
}

/**
 * Tách danh sách nhiều từ dán từ Excel/CSV (kể cả bảng lịch học 8–10 cột hoặc CSV 5 cột: Từ vựng,Loại từ,Cách đọc,Nghĩa,Ví dụ),
 * hoặc cú pháp rút gọn `từ | nghĩa | ví dụ | từ loại` hay `từ - nghĩa`.
 */
export function parseBulkCustomVocab(
  rawText: string,
  defaultCategory: string = 'Chung',
  now: Date = new Date()
): { items: CustomVocabItem[]; skippedLines: string[] } {
  const lines = rawText.split(/\r?\n/);
  const items: CustomVocabItem[] = [];
  const skippedLines: string[] = [];

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) return;

    // Bỏ qua dòng tiêu đề bảng Excel nếu người dùng copy cả dòng header
    if (
      line.toLowerCase().includes('từ vựng') &&
      line.toLowerCase().includes('nghĩa tiếng việt')
    ) {
      return;
    }

    if (line.includes('\t')) {
      const cols = line.split('\t').map((s) => s.trim());

      // Nhận diện bảng Lịch học Excel nhiều cột (có cột "Ngày X" và "Sáng/Chiều/Tối")
      const dayColIdx = cols.findIndex((c) => /^ngày\s*\d+/i.test(c));
      if (dayColIdx >= 0 && cols.length >= dayColIdx + 5) {
        const day = cols[dayColIdx];
        const session = cols[dayColIdx + 1];
        const word = cols[dayColIdx + 2];
        const pos = cols[dayColIdx + 3];
        const pron = cols[dayColIdx + 4];
        const meaning_vi = cols[dayColIdx + 5];
        const example = cols[dayColIdx + 6];

        if (word && meaning_vi) {
          const sttCandidate = Number(cols[dayColIdx - 1]);
          const explicitGroup =
            defaultCategory && defaultCategory.trim() && defaultCategory.trim() !== 'Chung'
              ? defaultCategory.trim()
              : undefined;
          items.push(
            createCustomVocabItem(
              {
                orderIndex: Number.isFinite(sttCandidate) && sttCandidate > 0 ? sttCandidate : undefined,
                word,
                pos,
                pronunciationHint: pron,
                meaning_vi,
                example,
                category: explicitGroup ?? (session ? `${day} • ${session}` : day),
              },
              new Date(now.getTime() + index)
            )
          );
          return;
        }
      }

      const [word, meaning_vi, example, pos, pronunciationHint] = cols;
      if (word && meaning_vi) {
        items.push(
          createCustomVocabItem(
            {
              word,
              meaning_vi,
              example,
              pos,
              pronunciationHint,
              category: defaultCategory,
            },
            new Date(now.getTime() + index)
          )
        );
        return;
      }
    }

    if (line.includes(',')) {
      const csvCols = parseCsvRow(line);
      // Bỏ qua dòng trống dạng ",,,," hoặc dòng ghi chú tiêu đề đầu file CSV
      if (csvCols.every((c) => !c)) return;
      if (csvCols.length >= 4 && csvCols.slice(1).every((c) => !c)) return;

      // Định dạng CSV 5 cột: Từ vựng, Loại từ, /Cách đọc/, Nghĩa tiếng Việt, Ví dụ
      if (csvCols.length >= 4 && csvCols[2]?.startsWith('/')) {
        const [word, pos, pronunciationHint, meaning_vi, example] = csvCols;
        if (word && meaning_vi) {
          items.push(
            createCustomVocabItem(
              {
                word,
                pos,
                pronunciationHint,
                meaning_vi,
                example,
                category: defaultCategory,
              },
              new Date(now.getTime() + index)
            )
          );
          return;
        }
      }
    }

    let parts: string[] = [];
    if (line.includes('|')) {
      parts = line.split('|').map((s) => s.trim());
    } else if (/\s+[-–—]\s+/.test(line)) {
      const match = line.match(/^(.+?)\s+[-–—]\s+(.+)$/);
      if (match) parts = [match[1].trim(), match[2].trim()];
    } else if (line.includes(':')) {
      const idx = line.indexOf(':');
      parts = [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
    }

    const [word, meaning_vi, example, pos] = parts;
    if (!word || !meaning_vi) {
      skippedLines.push(`Dòng ${index + 1}: "${line}"`);
      return;
    }

    items.push(
      createCustomVocabItem(
        {
          word,
          meaning_vi,
          example,
          pos,
          category: defaultCategory,
        },
        new Date(now.getTime() + index)
      )
    );
  });

  return { items, skippedLines };
}

/**
 * Sắp xếp tên nhóm theo đúng thứ tự:
 * 1) Các đợt 200 từ ("200 từ đầu" -> "200 từ T2" -> "200 từ T3"...)
 * 2) Các gói từ đề thi ("Tde1" -> "Tde2" -> "Tde3"...)
 * 3) Lộ trình Ngày 1..N và Sáng -> Chiều -> Tối
 * 4) Bảng chữ cái tiếng Việt
 */
export function compareCategoryLabels(a: string, b: string): number {
  const parseBatch = (label: string): number | null => {
    const trimmed = label.trim().toLowerCase();
    if (/^\d+\s*từ\s*đầu$/i.test(trimmed)) return 1;
    const m = trimmed.match(/^\d+\s*từ\s*t(\d+)$/i);
    if (m) return Number(m[1]);
    return null;
  };

  const ba = parseBatch(a);
  const bb = parseBatch(b);
  if (ba !== null && bb !== null) return ba - bb;
  if (ba !== null) return -1;
  if (bb !== null) return 1;

  const parseExamBatch = (label: string): number | null => {
    const m = label.trim().match(/^tde\s*(\d+)$/i);
    return m ? Number(m[1]) : null;
  };

  const ea = parseExamBatch(a);
  const eb = parseExamBatch(b);
  if (ea !== null && eb !== null) return ea - eb;
  if (ea !== null) return -1;
  if (eb !== null) return 1;

  const parseSchedule = (label: string) => {
    const m = label.match(/^ngày\s*(\d+)(?:\s*•\s*(.+))?$/i);
    if (!m) return null;
    const dayNum = Number(m[1]);
    const session = (m[2] ?? '').trim().toLowerCase();
    const sessionRank =
      session === 'sáng' ? 1 : session === 'chiều' ? 2 : session === 'tối' ? 3 : 4;
    return { dayNum, sessionRank };
  };

  const sa = parseSchedule(a);
  const sb = parseSchedule(b);
  if (sa && sb) {
    if (sa.dayNum !== sb.dayNum) return sa.dayNum - sb.dayNum;
    return sa.sessionRank - sb.sessionRank;
  }
  if (sa) return -1;
  if (sb) return 1;
  return a.localeCompare(b, 'vi');
}

/**
 * Rút ra từ gốc để gõ chính tả cho các mục có chú thích như "be (am/is/are)" -> "be", "a / an" -> "an".
 */
function extractSpellableWord(rawWord: string): string {
  const withoutParens = rawWord.replace(/\s*\([^)]*\)/g, '').trim();
  if (withoutParens.includes('/')) {
    const firstVariant = withoutParens.split('/')[0].trim();
    return firstVariant || withoutParens;
  }
  return withoutParens || rawWord.trim();
}

/**
 * Chuyển đổi 1 mục `CustomVocabItem` sang thẻ ôn Flashcard / Gõ từ riêng của "Từ vựng cập nhật".
 */
export function customItemToStudyCard(
  item: CustomVocabItem
): DefinitionSpellingQuestion {
  const spellWord = extractSpellableWord(item.word);
  const compactLen = Math.max(1, spellWord.replace(/\s+/g, '').length);
  // Với từ quá ngắn 1–2 ký tự (I, go, do, in, on, to...), để trống hint để người học tự nhớ & tự gõ toàn bộ từ!
  const hint = compactLen <= 2 ? '' : spellWord[0] ?? '';

  const extraFormNote =
    spellWord !== item.word.trim() ? ` • Dạng đầy đủ: ${item.word}` : '';

  const promptText = item.definition_en
    ? item.definition_en
    : `${item.meaning_vi}${item.pos ? ` (${item.pos})` : ''}`;

  let cleanExample = item.example || `Example: ${spellWord}.`;
  let extractedExampleVi: string | undefined;
  const splitEx = splitBilingualExample(cleanExample);
  if (splitEx.english) {
    cleanExample = splitEx.english;
    extractedExampleVi = splitEx.vi;
  }

  return {
    id: item.id,
    type: 'definition_spelling',
    part: 6,
    topic: 'shopping',
    prompt: promptText,
    prompt_pronunciation_vi: item.pronunciationHint || undefined,
    prompt_vi: item.definition_en
      ? `${item.meaning_vi}${item.pos ? ` (${item.pos})` : ''}`
      : undefined,
    hint,
    length: compactLen,
    answer: spellWord,
    answer_pronunciation_vi: item.pronunciationHint || undefined,
    meaning_vi: `${item.meaning_vi}${item.pos ? ` • ${item.pos}` : ''}${extraFormNote}`,
    example: cleanExample,
    example_vi: extractedExampleVi,
    explanation_vi:
      item.note ||
      `${item.category}${item.pronunciationHint ? ` • Cách đọc gợi ý: ${item.pronunciationHint}` : ''}${extraFormNote}`,
    source_page: item.orderIndex ?? 0,
    verified: true,
  };
}

/**
 * Tách câu ví dụ song ngữ kiểu "I am Hung. (Tôi là Hùng.)" thành phần tiếng Anh và phần dịch tiếng Việt.
 */
export function splitBilingualExample(rawExample?: string): {
  english: string;
  vi?: string;
} {
  if (!rawExample) return { english: '' };
  const trimmed = rawExample.trim();
  const viParenMatch = trimmed.match(
    /^(.*?)\s*\(([^)]*[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ][^)]*)\)\s*$/i
  );
  if (viParenMatch && viParenMatch[1].trim()) {
    return {
      english: viParenMatch[1].trim(),
      vi: viParenMatch[2].trim(),
    };
  }
  return { english: trimmed };
}

function normalizeViText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,;!?'"“”‘’]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripViAccents(text: string): string {
  return normalizeViText(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

export interface EnToViGradeResult {
  isCorrect: boolean;
  isAccentWarning: boolean;
  sm2Quality: 5 | 4 | 1;
  feedbackVi: string;
}

/**
 * Chấm câu trả lời khi người học nhìn từ tiếng Anh dịch sang tiếng Việt:
 * - Chấp nhận bất kỳ nghĩa đơn nào trong chuỗi phân tách bởi "/", ",", ";" (vd: "giá / mức giá" -> gõ "giá" hoặc "mức giá" đều đúng)
 * - Tự bỏ qua phần chú thích trong ngoặc đơn (vd: "nó (vật/con vật)" -> gõ "nó" vẫn đúng; "một (1)" -> gõ "một" vẫn đúng)
 * - Nếu gõ đúng nghĩa nhưng thiếu dấu tiếng Việt trên điện thoại -> vẫn tính đúng kèm nhắc dấu nhẹ
 */
export function gradeEnToViTranslation(
  userInput: string,
  targetMeaningVi: string
): EnToViGradeResult {
  const normUser = normalizeViText(userInput);
  if (!normUser) {
    return {
      isCorrect: false,
      isAccentWarning: false,
      sm2Quality: 1,
      feedbackVi: 'Bạn chưa nhập nghĩa tiếng Việt.',
    };
  }

  const withoutParens = targetMeaningVi.replace(/\([^)]*\)/g, ' ').trim();
  const rawCandidates = [
    targetMeaningVi,
    withoutParens,
    ...withoutParens.split(/[\/,;]+/),
    ...targetMeaningVi.split(/[\/,;]+/),
  ];

  const acceptedExact = new Set<string>();
  const acceptedNoAccent = new Set<string>();

  for (const cand of rawCandidates) {
    const clean = normalizeViText(cand.replace(/\([^)]*\)/g, ' '));
    if (clean) {
      acceptedExact.add(clean);
      const unaccented = stripViAccents(clean);
      if (unaccented.length >= 2) {
        acceptedNoAccent.add(unaccented);
      }
    }
    const fullClean = normalizeViText(cand);
    if (fullClean) {
      acceptedExact.add(fullClean);
    }
  }

  // Kiểm tra khớp chính xác (hoặc người học liệt kê nhiều nghĩa đúng ngăn bằng dấu phẩy / gạch chéo)
  if (acceptedExact.has(normUser)) {
    return {
      isCorrect: true,
      isAccentWarning: false,
      sm2Quality: 5,
      feedbackVi: 'Chính xác!',
    };
  }

  const userParts = userInput
    .split(/[\/,;]+/)
    .map((p) => normalizeViText(p))
    .filter(Boolean);
  if (userParts.length > 1 && userParts.every((p) => acceptedExact.has(p))) {
    return {
      isCorrect: true,
      isAccentWarning: false,
      sm2Quality: 5,
      feedbackVi: 'Chính xác!',
    };
  }

  // Kiểm tra gõ không dấu (vd gõ "gia" cho "giá", "khach san" cho "khách sạn")
  const userNoAccent = stripViAccents(normUser);
  if (userNoAccent.length >= 2 && acceptedNoAccent.has(userNoAccent)) {
    return {
      isCorrect: true,
      isAccentWarning: true,
      sm2Quality: 4,
      feedbackVi: 'Đúng nghĩa! (Lưu ý lần sau gõ đủ dấu tiếng Việt nhé)',
    };
  }

  return {
    isCorrect: false,
    isAccentWarning: false,
    sm2Quality: 1,
    feedbackVi: 'Chưa đúng nghĩa tiếng Việt.',
  };
}

export interface EnToViMcqOption {
  id: string;
  meaning_vi: string;
  isCorrect: boolean;
}

/**
 * Tạo 4 phương án trắc nghiệm nghĩa tiếng Việt (1 đúng + 3 nhiễu cùng loại từ/nhóm) cho bài tập nhìn Anh chọn Việt.
 */
export function buildEnToViMcqOptions(
  target: CustomVocabItem,
  pool: CustomVocabItem[],
  optionCount: number = 4
): EnToViMcqOption[] {
  const targetNorm = normalizeViText(target.meaning_vi);

  // Ưu tiên từ nhiễu có cùng loại từ (pos) để câu hỏi trắc nghiệm hợp lý hơn
  const samePos: CustomVocabItem[] = [];
  const otherPos: CustomVocabItem[] = [];

  for (const item of pool) {
    if (item.id === target.id) continue;
    if (normalizeViText(item.meaning_vi) === targetNorm) continue;
    if (target.pos && item.pos && item.pos.toLowerCase() === target.pos.toLowerCase()) {
      samePos.push(item);
    } else {
      otherPos.push(item);
    }
  }

  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const candidates = [...shuffle(samePos), ...shuffle(otherPos)];
  const usedMeanings = new Set<string>([targetNorm]);
  const distractors: EnToViMcqOption[] = [];

  for (const cand of candidates) {
    if (distractors.length >= optionCount - 1) break;
    const mNorm = normalizeViText(cand.meaning_vi);
    if (usedMeanings.has(mNorm)) continue;
    usedMeanings.add(mNorm);
    distractors.push({
      id: cand.id,
      meaning_vi: cand.meaning_vi,
      isCorrect: false,
    });
  }

  return shuffle([
    {
      id: target.id,
      meaning_vi: target.meaning_vi,
      isCorrect: true,
    },
    ...distractors,
  ]);
}

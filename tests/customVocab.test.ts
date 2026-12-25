import { describe, expect, it } from 'vitest';
import customVocabSeed from '../src/data/custom_vocab.json';
import part6Vocab from '../src/data/part6_vocab.json';
import {
  buildEnToViMcqOptions,
  compareCategoryLabels,
  createCustomVocabItem,
  customItemToStudyCard,
  gradeEnToViTranslation,
  parseBulkCustomVocab,
} from '../src/lib/customVocab';
import { sanitizeEnglishForSpeech } from '../src/lib/tts';

describe('Phần riêng "Từ vựng cập nhật" (Độc lập với Part 6)', () => {
  it('toàn bộ 160 câu định nghĩa Part 6 đều có đủ cách đọc gợi ý và dịch nghĩa tiếng Việt cho cả đề bài, từ đáp án và câu ví dụ', () => {
    expect(part6Vocab.length).toBe(160);
    for (const q of part6Vocab) {
      expect(q.prompt_pronunciation_vi?.startsWith('/')).toBe(true);
      expect(q.prompt_vi && q.prompt_vi.length > 5).toBe(true);
      expect(q.answer_pronunciation_vi?.startsWith('/')).toBe(true);
      expect(q.example_pronunciation_vi?.startsWith('/')).toBe(true);
      expect(q.example_vi && q.example_vi.length > 5).toBe(true);
    }
  });
  it('đã nạp đủ 800 từ vựng không trùng lặp: 200 ("200 từ đầu") + 200 ("200 từ T2") + 200 ("Tde1") + 200 ("Tde2")', () => {
    expect(customVocabSeed.length).toBe(800);

    const firstBatch = customVocabSeed.filter((x) => x.category === '200 từ đầu');
    const secondBatch = customVocabSeed.filter((x) => x.category === '200 từ T2');
    const examBatch1 = customVocabSeed.filter((x) => x.category === 'Tde1');
    const examBatch2 = customVocabSeed.filter((x) => x.category === 'Tde2');
    expect(firstBatch.length).toBe(200);
    expect(secondBatch.length).toBe(200);
    expect(examBatch1.length).toBe(200);
    expect(examBatch2.length).toBe(200);

    expect(firstBatch[0].word).toBe('I');
    expect(firstBatch[199].word).toBe('there');

    expect(secondBatch[0].word).toBe('find');
    expect(secondBatch[0].pronunciationHint).toBe('/phai-nờ/');
    expect(secondBatch[0].orderIndex).toBe(201);

    // Kiểm tra dòng CSV có dấu phẩy trong ngoặc kép được tách chuẩn
    const keepItem = secondBatch.find((x) => x.word === 'keep');
    expect(keepItem?.example).toBe('Keep quiet, please. (Vui lòng giữ yên lặng.)');

    expect(secondBatch[199].word).toBe('maybe');
    expect(secondBatch[199].orderIndex).toBe(400);

    expect(examBatch1[0].word).toBe('price');
    expect(examBatch1[0].orderIndex).toBe(401);
    expect(examBatch1[199].word).toBe('together');
    expect(examBatch1[199].orderIndex).toBe(600);

    expect(examBatch2[0].word).toBe('salad');
    expect(examBatch2[0].orderIndex).toBe(601);
    expect(examBatch2[199].word).toBe('modern');
    expect(examBatch2[199].orderIndex).toBe(800);

    // Đảm bảo toàn bộ 800 từ hoàn toàn không trùng nhau giữa các nhóm
    const allNormalized = customVocabSeed.map((x) => x.word.toLowerCase().trim());
    expect(new Set(allNormalized).size).toBe(800);

    const batchOrder = ['Tde2', '200 từ T2', 'Tde1', '200 từ đầu'].sort(
      compareCategoryLabels
    );
    expect(batchOrder).toEqual(['200 từ đầu', '200 từ T2', 'Tde1', 'Tde2']);
  });

  it('tạo thẻ từ mới đúng nhóm mặc định và chuẩn hóa khoảng trắng', () => {
    const item = createCustomVocabItem({
      word: '  deadline  ',
      pos: 'n',
      meaning_vi: '  hạn chót ',
    });
    expect(item.word).toBe('deadline');
    expect(item.meaning_vi).toBe('hạn chót');
    expect(item.category).toBe('Chung');
    expect(item.id.startsWith('cv-')).toBe(true);
  });

  it('tách danh sách từ dán hàng loạt từ bảng Excel (Tab), lộ trình Ngày/Ca học, dấu |, dấu - và dấu :', () => {
    const raw = `
      # Dòng ghi chú bỏ qua
      Ngày\tCa học\tTừ vựng\tLoại từ\tCách đọc gợi ý\tNghĩa tiếng Việt\tVí dụ ngắn (Anh – Việt)\tTrạng thái
      205\t201\tNgày 6\tSáng\tairport\tdanh từ\t/e-pót/\tsân bay\tAt the airport. (Ở sân bay.)\tChưa học
      reliable\tđáng tin cậy\tShe is reliable.\tadj
      appointment | cuộc hẹn | Make an appointment. | n
      confident - tự tin
      achieve : đạt được
      dong_loi_khong_co_nghia
    `;

    const { items, skippedLines } = parseBulkCustomVocab(raw, 'Công việc');
    expect(items.length).toBe(5);
    expect(skippedLines.length).toBe(1);

    expect(items[0].word).toBe('airport');
    expect(items[0].category).toBe('Công việc');
    expect(items[0].pos).toBe('danh từ');
    expect(items[0].pronunciationHint).toBe('/e-pót/');
    expect(items[0].meaning_vi).toBe('sân bay');

    // Khi để nhóm mặc định là "Chung", tự lấy cột Ngày / Ca học làm tên nhóm
    const autoDayGroup = parseBulkCustomVocab(
      '205\t201\tNgày 6\tSáng\tairport\tdanh từ\t/e-pót/\tsân bay\tAt the airport.\tChưa học'
    );
    expect(autoDayGroup.items[0].category).toBe('Ngày 6 • Sáng');

    expect(items[1].word).toBe('reliable');
    expect(items[1].meaning_vi).toBe('đáng tin cậy');
    expect(items[1].pos).toBe('adj');
    expect(items[1].category).toBe('Công việc');

    expect(items[3].word).toBe('confident');
    expect(items[3].meaning_vi).toBe('tự tin');
    expect(items[4].word).toBe('achieve');
    expect(items[4].meaning_vi).toBe('đạt được');
  });

  it('chuyển từ cá nhân sang thẻ ôn Flashcard / Gõ từ thông minh (xử lý từ ngắn 1-2 chữ và từ có chú thích ngoặc)', () => {
    const withoutDef = createCustomVocabItem({
      word: 'schedule',
      pos: 'n',
      meaning_vi: 'lịch trình',
    });
    const card1 = customItemToStudyCard(withoutDef);
    expect(card1.answer).toBe('schedule');
    expect(card1.hint).toBe('s');
    expect(card1.length).toBe(8);
    expect(card1.prompt).toContain('lịch trình');

    const shortWord = createCustomVocabItem({
      word: 'be (am/is/are)',
      pos: 'động từ',
      pronunciationHint: '/bi/',
      meaning_vi: 'thì, là, ở',
    });
    const cardShort = customItemToStudyCard(shortWord);
    expect(cardShort.answer).toBe('be');
    expect(cardShort.hint).toBe('');
    expect(cardShort.length).toBe(2);

    const slashWord = createCustomVocabItem({
      word: 'a / an',
      pos: 'mạo từ',
      meaning_vi: 'một',
    });
    const cardSlash = customItemToStudyCard(slashWord);
    expect(cardSlash.answer).toBe('a');
    expect(cardSlash.hint).toBe('');
    expect(cardSlash.length).toBe(1);

    expect(sanitizeEnglishForSpeech('I am Hung. (Tôi là Hùng.)')).toBe('I am Hung.');
    expect(sanitizeEnglishForSpeech('a / an')).toBe('a , an');
  });

  it('chấm chính xác bài tập nhìn từ tiếng Anh dịch sang tiếng Việt (Gõ nghĩa & Trắc nghiệm 4 nghĩa)', () => {
    // Chấp nhận từng nghĩa lẻ ngăn bởi "/" hoặc "," và bỏ qua phần chú thích trong ngoặc
    expect(gradeEnToViTranslation('giá', 'giá / mức giá').isCorrect).toBe(true);
    expect(gradeEnToViTranslation('mức giá', 'giá / mức giá').isCorrect).toBe(true);
    expect(gradeEnToViTranslation('nó', 'nó (vật/con vật)').isCorrect).toBe(true);
    expect(gradeEnToViTranslation('một', 'một (1)').isCorrect).toBe(true);
    expect(gradeEnToViTranslation('là', 'thì, là, ở').isCorrect).toBe(true);

    // Chấp nhận gõ thiếu dấu tiếng Việt trên điện thoại kèm nhắc dấu nhẹ
    const noAccent = gradeEnToViTranslation('khach san', 'khách sạn');
    expect(noAccent.isCorrect).toBe(true);
    expect(noAccent.isAccentWarning).toBe(true);

    // Từ sai nghĩa phải trả về false
    expect(gradeEnToViTranslation('bệnh viện', 'khách sạn').isCorrect).toBe(false);

    // Sinh đủ 4 lựa chọn trắc nghiệm không trùng nghĩa, đúng 1 đáp án đúng
    const target = customVocabSeed[0];
    const options = buildEnToViMcqOptions(target, customVocabSeed, 4);
    expect(options.length).toBe(4);
    expect(options.filter((o) => o.isCorrect).length).toBe(1);
    expect(new Set(options.map((o) => o.meaning_vi)).size).toBe(4);
  });
});

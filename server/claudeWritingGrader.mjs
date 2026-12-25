/**
 * Module server-side gọi Claude API (Anthropic Messages API) để chấm bài Writing 25–35 từ.
 * TUYỆT ĐỐI chỉ chạy ở phía server/proxy (đọc `process.env.ANTHROPIC_API_KEY`), không bao giờ đóng gói ra trình duyệt.
 */

export function countEnglishWordsServer(text) {
  const cleaned = String(text ?? '').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export async function gradeWritingWithClaude({
  studentText,
  promptSummary,
  stimulusText,
  requiredPoints,
  apiKey = process.env.ANTHROPIC_API_KEY,
  model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514',
}) {
  const trimmed = String(studentText ?? '').trim();
  if (!trimmed) {
    return {
      status: 400,
      body: { error: 'Bài viết không được để trống.' },
    };
  }
  if (trimmed.length > 1200) {
    return {
      status: 400,
      body: { error: 'Bài viết quá dài (tối đa 1200 ký tự cho bài viết ngắn 25–35 từ).' },
    };
  }

  if (!apiKey) {
    return {
      status: 503,
      body: {
        error: 'MISSING_API_KEY',
        message:
          'Chưa cấu hình biến môi trường ANTHROPIC_API_KEY ở phía proxy server (.env).',
      },
    };
  }

  const wordCount = countEnglishWordsServer(trimmed);
  const pointsText = Array.isArray(requiredPoints)
    ? requiredPoints.map((p, idx) => `${idx + 1}. ${p}`).join('\n')
    : '';

  const systemInstruction = `Bạn là giám khảo chấm thi viết tiếng Anh trình độ sơ cấp A2 cho học viên người Việt.
Hãy chấm bài viết ngắn (mục tiêu 25–35 từ) theo đúng 3 tiêu chí (mỗi tiêu chí từ 0 đến 5 điểm, tổng 15 điểm):
1. Đủ ý yêu cầu (contentScore: 0-5): Bài viết có trả lời rõ ràng đủ 3 ý yêu cầu của đề không?
2. Ngữ pháp & Từ vựng (languageScore: 0-5): Đúng ngữ pháp A2 cơ bản, chính tả và dùng từ tự nhiên không?
3. Độ dài (lengthScore: 0-5): Số từ hiện tại là ${wordCount} từ (chuẩn 25–35 từ đạt 5/5; 20–24 hoặc 36–42 từ đạt 3-4/5; quá ngắn <18 hoặc quá dài >48 từ đạt 1-2/5).

CHỈ trả về đúng 1 JSON object hợp lệ (không bọc markdown code fence) theo cấu trúc:
{
  "contentScore": number,
  "languageScore": number,
  "lengthScore": number,
  "contentFeedbackVi": "nhận xét ngắn gọn tiếng Việt về 3 ý nội dung",
  "languageFeedbackVi": "nhận xét tiếng Việt về ngữ pháp, từ vựng, lỗi chính tả nếu có",
  "lengthFeedbackVi": "nhận xét tiếng Việt về độ dài ${wordCount} từ",
  "overallCommentVi": "lời khuyên tổng quát thân thiện khích lệ học viên",
  "correctedText": "bản sửa tiếng Anh tự nhiên trình độ A2 dài khoảng 28-34 từ giữ nguyên ý của học viên"
}`;

  const userMessage = `Đề bài: ${promptSummary || ''}
Ngữ cảnh / Thư gốc:
${stimulusText || ''}

3 ý bắt buộc phải có:
${pointsText}

Bài làm của học viên (${wordCount} từ):
"""
${trimmed}
"""`;

  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 700,
        temperature: 0.2,
        system: systemInstruction,
        messages: [{ role: 'user', content: userMessage }],
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      return {
        status: resp.status,
        body: {
          error: 'UPSTREAM_CLAUDE_ERROR',
          message: `Claude API trả về mã lỗi ${resp.status}.`,
          detail: errText.slice(0, 300),
        },
      };
    }

    const data = await resp.json();
    const rawText =
      data?.content?.find((c) => c.type === 'text')?.text?.trim() ?? '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return {
        status: 502,
        body: { error: 'INVALID_AI_FORMAT', message: 'Phản hồi từ AI không đúng định dạng JSON.' },
      };
    }

    const parsed = JSON.parse(jsonMatch[0]);
    const clamp5 = (n) => Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
    const contentScore = clamp5(parsed.contentScore);
    const languageScore = clamp5(parsed.languageScore);
    const lengthScore = clamp5(parsed.lengthScore);

    return {
      status: 200,
      body: {
        source: 'claude_api',
        wordCount,
        contentScore,
        languageScore,
        lengthScore,
        totalScore: contentScore + languageScore + lengthScore,
        contentFeedbackVi: String(parsed.contentFeedbackVi ?? ''),
        languageFeedbackVi: String(parsed.languageFeedbackVi ?? ''),
        lengthFeedbackVi: String(parsed.lengthFeedbackVi ?? ''),
        overallCommentVi: String(parsed.overallCommentVi ?? ''),
        correctedText: String(parsed.correctedText ?? trimmed),
      },
    };
  } catch (err) {
    return {
      status: 500,
      body: {
        error: 'PROXY_NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Lỗi kết nối tới Claude API.',
      },
    };
  }
}

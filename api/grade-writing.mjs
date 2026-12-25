import { gradeWritingWithClaude } from '../server/claudeWritingGrader.mjs';

/**
 * Serverless Proxy Endpoint (`/api/grade-writing`) tương thích Vercel / Node Serverless.
 * Giữ `ANTHROPIC_API_KEY` hoàn toàn ở biến môi trường server, không bao giờ lộ ở frontend.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
    return;
  }

  let payload = req.body;
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload);
    } catch {
      payload = {};
    }
  }

  const result = await gradeWritingWithClaude(payload || {});
  res.statusCode = result.status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(result.body));
}

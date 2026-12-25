# Ứng dụng học Từ vựng & Luyện thi Tiếng Anh A2 (PWA)

Ứng dụng web (Progressive Web App) mobile-first giúp học viên Việt Nam học từ vựng và ôn luyện đầy đủ **4 kỹ năng (Reading, Writing, Listening, Speaking)** trình độ tiếng Anh sơ cấp A2 từ tài liệu tổng hợp `BAN_TONG_HOP_A2_Day_du.pdf` (55 trang).

## Tổng quan kho dữ liệu đã số hóa từ PDF
- **Part 6 – Học Từ vựng (Trọng tâm)**: Đủ **231 câu** (trang 23–27), đã gộp từ trùng & sửa lỗi in ấn thành **160 thẻ từ duy nhất** chia theo 9 chủ đề, kèm nghĩa tiếng Việt, ví dụ, phát âm `en-GB`, thuật toán **SM-2** và **Sổ từ khó**.
- **Reading Part 1–5**:
  - Part 1: 13 Notice nối biển báo A–H (65 câu)
  - Part 2: 11 bài Test điền câu A/B/C (56 câu)
  - Part 3a: 14 bài Test hội thoại ngắn A/B/C (70 câu)
  - Part 3b: 8 đoạn hội thoại dài ghép A–H (40 câu)
  - Part 4: 4 bài báo Right/Wrong/Doesn't say & chọn người (28 câu)
  - Part 5: 8 bài đọc điền từ ngữ pháp A/B/C (64 câu)
- **Part 7**:
  - Open Cloze (Câu 41–50): 12 bức thư/email điền 1 từ (120 câu)
  - Điền Form (Câu 51–55): 20 bộ hồ sơ thư + quảng cáo điền biểu mẫu (100 câu)
- **Writing (25–35 từ)**: 22 đề viết Note / Email / Postcard (trang 39–40) có bộ đếm từ và chấm theo 3 tiêu chí qua **Claude API Proxy bảo mật**.
- **Listening Part 1–5**: 27 đề gắn theo số Track (135 câu) với trình phát hỗ trợ tua `-5s`, nghe lại, tốc độ `0.75x / 1x` và placeholder khi chưa chép `.mp3`.
- **Speaking Cards**: 22 cặp thẻ hỏi – đáp theo Poster & 5 gợi ý (trang 51–55, 110 cặp câu mẫu có phát âm `en-GB`).
- **Chế độ Thi thử bấm giờ**: Tự chọn Part hoặc bốc đề chuẩn 55 câu, đếm ngược tự nộp bài, chấm điểm từng Part.

---

## 1. Cách chạy ứng dụng

```bash
# Cài đặt thư viện
npm install

# Chạy máy chủ phát triển (đã tích hợp sẵn proxy /api/grade-writing)
npm run dev

# Chạy toàn bộ unit test (SM-2, chấm điểm, đếm từ, thi thử, bảo mật API key)
npm test

# Đóng gói bản Production PWA
npm run build
npm run preview
```

> **Cài lên điện thoại (PWA)**: Chạy `npx vite --host`, mở địa chỉ IP mạng LAN trên Safari (iOS) hoặc Chrome (Android), bấm **"Cài đặt"** hoặc **"Thêm vào màn hình chính" (Add to Home Screen)**. Sau lần mở đầu tiên, ứng dụng hoạt động ngoại tuyến (offline) hoàn toàn!

---

## 2. Cấu hình chấm bài Writing bằng Claude AI (Bảo mật API Key)

Khóa API **tuyệt đối không nằm ở frontend**. Để bật chấm bài Writing bằng Claude AI:

1. Sao chép file `.env.example` thành `.env` tại thư mục gốc `d:\Downloads\A2\app\.env`:
   ```env
   ANTHROPIC_API_KEY=sk-ant-api03-...
   ANTHROPIC_MODEL=claude-sonnet-4-20250514
   ```
   *(Lưu ý: KHÔNG đặt tiền tố `VITE_` trước `ANTHROPIC_API_KEY`).*
2. Khi chạy `npm run dev` hoặc `npm run preview`, middleware server trong `vite.config.ts` tự động nhận `/api/grade-writing`.
3. Khi triển khai lên môi trường thực tế:
   - **Vercel**: File `api/grade-writing.mjs` tự động chạy dưới dạng Serverless Function — chỉ cần khai báo `ANTHROPIC_API_KEY` trong phần Environment Variables của Vercel.
   - **Tự host Node.js**: Chạy `npm run start:proxy` (`server/proxy.mjs`, cổng mặc định `8787`) và trỏ reverse-proxy `/api/grade-writing` về cổng này.
4. Nếu chưa cấu hình key hoặc đang offline, ứng dụng tự động dùng chế độ **Chấm sơ bộ cục bộ & đối chiếu Bài mẫu chuẩn A2**.

---

## 3. Cách thêm file Audio cho phần Listening

Chép các file `.mp3` vào thư mục `public/audio/` theo đúng danh sách tên file trong `public/audio/README.txt`:
- Ví dụ: `public/audio/track-43.mp3`, `public/audio/track-06.mp3`, `public/audio/track-02.mp3`...
- (Tùy chọn) Nếu muốn hiển thị thêm hình cắt gốc cho các câu chọn tranh Listening Part 1, đặt ảnh `.png` vào `public/images/listening/` theo hướng dẫn trong `public/images/listening/README.txt`.

---

## 4. Cách thêm bài tập mới & Duyệt đáp án

1. Toàn bộ bài tập nằm dưới dạng JSON tĩnh trong `src/data/`:
   - `part6_vocab.json`, `reading_p1.json`, `reading_p2.json`, `reading_p3a.json`, `reading_p3b.json`, `reading_p4.json`, `reading_p5.json`, `reading_p7_cloze.json`, `reading_p7_form.json`
   - `listening_p1.json` .. `listening_p5.json`, `speaking_cards.json`, `writing_prompts.json`
2. Do PDF gốc không kèm đáp án, mọi câu hiện được đánh dấu `"verified": false`. Khi bạn rà soát xong câu nào, đổi thành `"verified": true`.
3. Sau khi chỉnh sửa hoặc thêm câu mới vào JSON, chạy `npm test` để hệ thống tự động kiểm tra cấu trúc dữ liệu!

---

## 5. Chuyển đổi lưu trữ sang Supabase sau này

Toàn bộ thao tác đọc/ghi tiến độ SM-2, điểm từng đề và lịch sử thi thử đều đi qua interface `IStorageAdapter` tại `src/services/storage/types.ts`. Khi cần đồng bộ tài khoản đám mây, chỉ cần viết class `SupabaseStorageAdapter implements IStorageAdapter` và thay thế 1 dòng khởi tạo duy nhất tại `src/services/storage/index.ts`.

---

## Lưu ý Bản quyền
Ứng dụng phục vụ mục đích học tập cá nhân / nội bộ từ tài liệu tổng hợp `BAN_TONG_HOP_A2_Day_du.pdf`, không sử dụng tên thương hiệu hay logo của bất kỳ tổ chức khảo thí nào.

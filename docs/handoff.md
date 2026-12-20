# Bàn giao / Handoff

## Trạng thái thực tế

Bản local hiện là một ứng dụng tự học có thể sử dụng ngay khi chưa có dịch vụ cloud:

- 7 khu vực: Học tập, Luyện tập, Bài tập, Thư viện, Bộ đề, Báo cáo, Settings.
- 13 chương, 41 mục học, 71 câu authored; mỗi câu có lời giải, công thức, ví dụ, bước làm, lỗi dễ nhầm và nguồn slide cụ thể.
- Lưu tiến độ, ghi chú, câu đánh dấu, phiên luyện/thi và lịch sử trên trình duyệt; có xuất/nhập bản sao.
- Luyện trắc nghiệm/trả lời ngắn tối đa 4 ký tự, trộn câu/đáp án theo ID, khôi phục phiên, hạn chót tuyệt đối và lịch sử submit idempotent.
- 6 mô phỏng nhỏ: process state, FCFS/SJF, paging, race/mutex, deadlock và disk FCFS/SSTF.
- Phòng code có Python/C/C++/Java, đổi cỡ, kéo, thu nhỏ, phóng to, PiP khi trình duyệt hỗ trợ; **không giả chạy mã** khi chưa có sandbox endpoint.
- Góp ý giữ bản nháp khi Firebase chưa sẵn sàng. Analytics mặc định tắt và chỉ gửi sau opt-in; nhãn `ownerDevice` là tự khai, không fingerprint.

## Bằng chứng kiểm tra gần nhất

Chạy tại `course-web/` bằng `npm.cmd` trên PowerShell:

```powershell
npm.cmd test                         # 398 tests / 6 files pass
npm.cmd run check                    # TypeScript pass
npm.cmd run build -- --base=./      # Vite production build pass
cd functions; npm.cmd test          # 6 node:test pass
cd functions; npm.cmd run check     # Node syntax pass
cd ..; python -X utf8 scripts/browser_check.py
```

Browser acceptance đã chạy bằng Microsoft Edge `159.0.4402.72`, tại `http://127.0.0.1:5173/`: 11/11 checks pass, không page error; các viewport 375, 768, 1440 px không overflow ngang. Bằng chứng local nằm trong `private/qa/` và không phát hành.

## Chưa làm / cần người có quyền thực hiện

- Chưa có Firebase web config, Authorized Domains, App Check key, Google provider, rules/emulator integration hoặc production deploy được xác minh. `VITE_*` config là public build config, không đặt private key/service account.
- Chưa có compiler sandbox thật. Cần endpoint HTTPS do người quản trị kiểm soát, verify Firebase ID token, CORS allowlist, quota, isolation, kill process tree và không log source/stdin/token. Xem `docs/compiler.md`.
- GitHub repo `nguyenminhhieu19nht/nmhdh` đã tạo public và dùng branch `gh-pages` cho bản build; cập nhật Pages bằng build cục bộ rồi đẩy `dist/` vào branch này. GitHub token hiện tại thiếu scope `workflow`, nên không dùng Actions để deploy.
- Phạm vi giữa/cuối kỳ, số câu/thời lượng và ranh giới chương chỉ là lộ trình biên soạn/tạm thời; không phải đề chính thức. Các câu đều `authored`, không tuyên bố ngân hàng đề gốc.
- Nội dung đã qua schema/provenance và AI self-review; chưa được giảng viên hoặc reviewer học thuật độc lập duyệt. `docs/content-validation.md` ghi rõ các giả thiết và caveat.
- PDF không trích được text trong audit không được biến thành bằng chứng; nguồn thô, báo cáo sinh viên và metadata cá nhân không vào public.
- Build cảnh báo một chunk Firebase lớn hơn 500 kB; không phải lỗi chức năng. Có thể code-split SDK ở một vòng tối ưu riêng.

## Cách chạy local

```powershell
cd course-web
npm.cmd install --no-audit --no-fund
npm.cmd run dev -- --port 5173
```

Mở địa chỉ Vite in ra. Để kiểm provenance local đầy đủ, đặt `CONTENT_REQUIRE_PRIVATE_SOURCES=1` trước `npm.cmd test`; CI/public checkout không có `private/` sẽ skip các kiểm tra private và không được gọi là đã xác minh nguồn local.

## English mirror

The local app is usable offline/local-first with seven areas, 13 chapters, 41 lessons, 71 authored questions, explanations, simulations, progress/history, settings and a compiler UI that honestly reports an unavailable sandbox. Latest evidence: root tests, TypeScript check, production build, 6 Functions tests, and 11/11 Edge browser checks at 375/768/1440 px. Firebase, GitHub Pages deployment and the compiler sandbox are **not configured or live**. Exam scope/timing is provisional; content is not independently academically approved or an official exam bank. See `docs/firebase.md`, `docs/compiler.md` and `docs/content-validation.md` before production setup.

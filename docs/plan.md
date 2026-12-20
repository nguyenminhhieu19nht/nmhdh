# Kế hoạch triển khai NMHĐH

## Mục tiêu và kiến trúc
Web học từ nền tảng đến ôn thi, 7 khu vực Học tập / Luyện tập / Bài tập / Thư viện / Bộ đề / Báo cáo / Settings. Vite + TypeScript nhẹ, nội dung JSON có nguồn; local-first khi Firebase chưa cấu hình. GitHub Pages phục vụ static; Firebase Auth + Firestore lưu theo tài khoản; API tùy chọn nhận phản hồi/telemetry có kiểm soát và chạy mã qua sandbox riêng.

## Các gói công việc
- [x] Kiểm kê PDF/PPTX, trích chữ riêng, phát hiện trùng byte/nội dung và ghi giới hạn quyền công bố.
- [x] Biên soạn bài học, câu hỏi có nguồn theo chương; nhận diện ranh giới giữa/cuối kỳ, mọi đề mô phỏng gắn nhãn rõ.
- [x] Lõi trộn theo ID, chấm trắc nghiệm/lời ngắn tối đa 4 ký tự, khôi phục phiên, hạn chót tuyệt đối, ghi lịch sử một lần.
- [x] UI HIG cho web, tương tác CPU/bộ nhớ/tiến trình, 7 mục, cài đặt, tiến độ học và ghi chú lớp.
- [x] Firebase adapter/auth/sync, rules chủ sở hữu/admin, phản hồi, thống kê minh bạch; production chưa cấu hình.
- [x] Compiler mini có thu nhỏ/đóng/resize và sandbox adapter, không giả vờ biên dịch khi thiếu runtime.
- [x] Unit/content/browser tests, build subpath, tài liệu triển khai GitHub Pages/Firebase và bàn giao.

## Xác minh
`npm test`, `npm run check`, `npm run build`; Python Playwright dùng Edge/Chrome cài sẵn, kiểm 375/768/1440px, các route, trộn/chấm/reload/hết hạn/settings/report/compiler. Security rules cần emulator riêng nếu runtime cho phép; thiếu Firebase config/account phải ghi chưa kiểm live.

## Giới hạn đang biết
Workspace ban đầu chỉ có thư mục Lý thuyết và Thực hành, chưa có repo. Chưa có Firebase web config, quyền admin, compiler endpoint, repo Pages hay xác nhận bản quyền nguồn. Không tự công khai tài liệu thô. Không thể cam kết mọi kiến thức đã chuyên gia duyệt chỉ từ test phần mềm.

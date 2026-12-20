# NMHĐH · Quy tắc dự án

- Đây là dự án mới cho môn Nhập môn hệ điều hành, mã 502047 cần đối chiếu đề cương. Tài liệu PPLT/TCMT chỉ là kinh nghiệm, không là nội dung môn.
- Nguồn gốc nằm ngoài `course-web/`. Không sửa/xóa bản gốc; không đưa PDF/PPTX, thông tin sinh viên, khóa quản trị hoặc dữ liệu người học vào public/Git.
- Frontend: Vite + TypeScript thuần, hash routing để chạy GitHub Pages subpath. Không tự thêm framework.
- Nội dung chuẩn: `content/*.json`; mỗi bài/câu có ID bền và trỏ nguồn cụ thể. Phân biệt tự soạn, biên tập, nguyên bản; không gắn đã duyệt học thuật khi chỉ kiểm schema.
- Thi giữa/cuối kỳ trắc nghiệm trên máy là thông tin người dùng cung cấp. Phạm vi, số câu, thời lượng trong app phải ghi mô phỏng nếu chưa có nguồn chính thức.
- UI theo Apple HIG thích nghi cho web; nút, focus, trạng thái, responsive theo ui-ux-pro-max. Không dùng SF Symbols ngoài điều kiện giấy phép; dùng SVG riêng.
- Firebase tách Auth/Firestore/quyền admin. Không dùng cấu hình client làm bí mật; admin qua custom claim do máy chủ cấp. Không theo dõi bí mật/fingerprint.
- Compiler không chạy mã tùy ý trong shell máy chủ ứng dụng. Chỉ endpoint sandbox được cấu hình; trạng thái chưa cấu hình phải nói thật.
- Kiểm thử browser/build nặng từng lượt một. Không auto commit/push/deploy dịch vụ tốn phí.
- Ghi kết quả thực, lệnh tái lập và việc chưa xong vào docs/handoff.md; giữ hướng dẫn sản phẩm Việt trước, English tương đương.

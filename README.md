# Hệ điều hành · Học hiểu, nhớ lâu

Website học và luyện Nhập môn Hệ điều hành TDTU, thiết kế để dùng trên điện thoại, máy tính bảng và máy tính. Ứng dụng hoạt động local-first; không cần đăng nhập để học, luyện câu hỏi, dùng mô phỏng hay lưu tiến độ trên thiết bị.

## Chạy thử trên máy

```powershell
npm.cmd install
npm.cmd run dev
```

## Kiểm thử và build

```powershell
npm.cmd test
npm.cmd run check
npm.cmd run build -- --base=./
```

## Xuất bản

GitHub Pages được cấu hình qua GitHub Actions workflow thủ công `.github/workflows/pages.yml`. Repo này dùng Vite với base path tương đối để hỗ trợ Pages subpath. Build không yêu cầu Firebase secrets. Nếu người quản trị cấu hình biến Firebase/App Check/Compiler trong GitHub Actions Variables thì chúng sẽ được nhúng vào bundle tĩnh; chỉ cung cấp cấu hình public, tuyệt đối không dùng service-account/private key.

## Lưu ý về nội dung và dịch vụ

- Câu hỏi là nội dung biên soạn có gắn nguồn slide; không phải ngân hàng đề thi chính thức.
- Phạm vi giữa/cuối kỳ, thời lượng và số câu thi thử là mô phỏng, cần xác nhận với giảng viên.
- Firebase sync, góp ý cloud, analytics và chạy mã sandbox chỉ hoạt động sau khi người quản trị cấu hình và triển khai backend tương ứng. Khi thiếu cấu hình, phần học cục bộ vẫn dùng được và giao diện báo rõ trạng thái.
- Chưa có phê duyệt học thuật độc lập. Xem `docs/content-validation.md`, `docs/firebase.md`, `docs/compiler.md` và `docs/handoff.md`.
- Nguồn PDF/PPTX thô, source inventory riêng và báo cáo người học không nằm trong repo public.

## English

Responsive local-first study website for TDTU Intro to Operating Systems. Learning and local progress work without sign-in. Question content is authored with slide provenance, not an official exam bank. Exam scope/timing is provisional. Firebase cloud features and remote compiler execution require separate operator configuration and deployment; the app does not claim they are live by default. See the Vietnamese-first documentation listed above.

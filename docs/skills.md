# Điều phối skills — web Nhập môn Hệ điều hành TDTU

## Nguyên tắc

- Stack đích: Vite + TypeScript + DOM/CSS thuần, không React; hash routing trên GitHub Pages subpath, backend Firebase riêng. Tuân thủ `../AGENTS.md` trước hướng dẫn trong file này.
- `superpowers` giữ quy trình hiểu → triển khai nhỏ → kiểm chứng; `skill-router` chọn lại khi đổi giai đoạn, runtime hoặc xuất hiện lỗi lặp. Không cần nạp lại skill đã có trong phiên.
- Mỗi giai đoạn chỉ nạp 1–3 skill thực sự cần; tài liệu tham chiếu đọc theo nhánh. Skill không đồng nghĩa công cụ/runtime đã cài và không cấp quyền deploy, chi tiền hoặc thay cấu hình.
- `apple-hig` quyết định ngôn ngữ thị giác, phân cấp và điều hướng; `ui-ux-pro-max` hỗ trợ controls, trạng thái, tương tác và responsive. Nếu xung đột, giữ hướng HIG nhưng ưu tiên semantic HTML, khả năng truy cập và quy ước trình duyệt; không biến web thành bản giả lập iOS. Dùng SVG riêng thay vì SF Symbols ngoài điều kiện giấy phép; sản phẩm Việt trước, English tương đương.

## Ma trận theo giai đoạn

| Giai đoạn | Chọn tối thiểu / khi nào mở rộng | Rủi ro và bằng chứng cần có |
| --- | --- | --- |
| Nguồn PDF/PPTX | Dùng reader/extractor hiện có trước. Khi cần trích xuất chuyên sâu: `anthropic-skills` để chọn đúng nhánh PDF **hoặc** PPTX, xử lý tuần tự. `research` chỉ khi phải đối chiếu kiến thức bên ngoài và lưu kết quả có nguồn. | `content/*.json` giữ ID bền + nguồn trang/slide, nhãn tự soạn/biên tập/nguyên bản; kiểm schema không phải duyệt học thuật. Đối chiếu mã 502047 và đề cương, đánh dấu nguồn cộng đồng là thứ cấp; phạm vi/số câu/thời lượng chưa có nguồn chính thức phải ghi mô phỏng. Soát tiếng Việt, bảng, công thức, hình và đáp án bằng mẫu đọc trực quan. OCR có thể cần runtime khác: kiểm trước, không tự cài. Không sửa bản gốc hay đưa PDF/PPTX và thông tin sinh viên lên public/Git. |
| App Vite TypeScript | `apple-hig` + `ui-ux-pro-max` khi thiết kế/triển khai UI. Không nạp React, Next.js, shadcn, MUI hoặc Fluent chỉ vì có sẵn trong catalog. | Kiểm phiên bản từ package/lockfile khi có; build và typecheck bằng script thật. Kiểm màn hình hẹp, bàn phím, focus, tên truy cập, contrast, reduced motion và trạng thái loading/empty/error. Không lấy lệnh test giả định làm bằng chứng. |
| Firebase Auth | Tài liệu Firebase chính hãng phù hợp phiên bản SDK; `context7` chỉ khi cần ví dụ API khớp phiên bản mà nguồn hiện có chưa đủ. | Kiểm authorized domains cho host Pages và localhost, provider, đăng nhập/đăng xuất/khôi phục phiên, lỗi popup/redirect. Không mặc định email mang tên miền trường đã là tài khoản đủ quyền; admin qua custom claim do máy chủ cấp và kiểm ở backend. Client config không phải secret hoặc cơ chế cấp quyền; không fingerprint/theo dõi bí mật. |
| Firestore + Functions | `superpowers` theo nhánh test/debug; Firebase docs và Emulator Suite. Không có skill Firebase chuyên dụng trong catalog hiện tại: không tự cài thêm. | Rules deny-by-default, test user A/B/khách và dữ liệu sai schema. Admin SDK bỏ qua Rules nên Functions phải tự kiểm auth/quyền, dữ liệu đầu vào và quota. Chốt Node runtime được Functions hỗ trợ, region, CORS/callable, billing trước deploy; emulator không chứng minh đầy đủ IAM/quota production. |
| GitHub Pages | Dùng hướng dẫn Vite/Pages và công cụ repo hiện có; không dùng `deploy-to-vercel`. Chỉ thêm `gitleaks` khi thực hiện rà secret được phép. | Kiểm `base` theo repo, asset URL, hash routing và refresh deep-link. Build artifact không chứa secret; `VITE_*` là công khai. Pages chỉ phục vụ tĩnh, không chạy Functions. Kiểm workflow permissions tối thiểu, nguồn artifact và smoke test URL thật sau deploy được cho phép. |
| Compiler sandbox | `superpowers` cho phân tích biên tin cậy và test lỗi; `research` khi phải chọn dịch vụ/runtime sandbox. `prototype` chỉ khi có câu hỏi cần thử nghiệm bỏ đi rõ ràng. | Frontend → backend có auth/quota → executor cô lập; secret compiler chỉ ở server. Không chạy code người học trực tiếp trong Functions hay shell máy host. Worker chỉ giúp tránh treo UI, không tự tạo biên bảo mật; WASM không mặc nhiên hỗ trợ Linux/POSIX. Kiểm timeout, hủy job, giới hạn CPU/RAM/output, network/filesystem, lạm dụng và XSS đầu ra. Mô phỏng thuật toán không được gắn nhãn compiler thật. |
| QA browser | Browser host cho smoke test; `playwright` khi viết/chạy test hồi quy. Chỉ chọn `agent-browser` thay thế khi CLI thực sự cần; `web-design-guidelines` khi audit source; `lighthouse` khi cần đo performance/accessibility. Không nạp cả bộ cùng lúc. | Một browser/build/scanner nặng mỗi lần. Dùng browser cài sẵn, phiên có phạm vi, dữ liệu giả; không tự tải browser binary. Ghi viewport, URL/build, kết quả thực tế, console/network lỗi và ảnh khi cần. Test offline/backend thiếu cấu hình, auth, lưu tiến độ, điều hướng và compiler fail/cancel; dừng process do mình mở. |

## Biên runtime và dữ liệu

- Tách frontend, Functions và executor; giữ dependencies tại dự án, không đổi settings toàn cục. Khóa phiên bản bằng lockfile; kiểm Node của Vite, CLI và Functions riêng thay vì lấy Node host làm chuẩn chung.
- Emulator cần Firebase CLI và Java phù hợp phiên bản; lần chạy đầu có thể tải binary. Chỉ khởi động sau khi được phép, giới hạn `--only` vào sản phẩm cần và ưu tiên project ID `demo-*` nhất quán để tránh chạm production; cấu hình Rules rõ ràng.
- Không đọc credential store hay in token; service-account, compiler key, Admin SDK credential không được vào frontend, PDF sinh ra, log hoặc Git. Firebase browser API key chỉ được công khai khi dùng đúng Firebase API và có restrictions thích hợp; quyền dữ liệu vẫn do Rules/IAM và kiểm tra backend quyết định. App Check bổ sung chống lạm dụng, không thay thế phân quyền.
- Dự án chưa đủ runtime/backend thì hiển thị chế độ demo và lỗi cấu hình rõ ràng; không báo đăng nhập, đồng bộ hoặc biên dịch thành công bằng dữ liệu giả.
- Khi bàn giao triển khai, ghi lệnh tái lập, kết quả thật và phần chưa xong vào `handoff.md` trong cùng thư mục; file skills chỉ giữ hướng dẫn lâu dài. Không auto commit/push/deploy dịch vụ tốn phí.

## Checklist nghiệm thu 8 điểm

1. [ ] Kiểm instructions, package/lockfile và runtime hiện tại; chỉ nạp skill phục vụ giai đoạn đang làm.
2. [ ] Học liệu có dấu nguồn trang/slide; mẫu PDF/PPTX, tiếng Việt và đáp án được đối chiếu; quyền công bố đã rõ.
3. [ ] UI theo HIG; controls có semantic HTML, keyboard/focus, responsive và đủ trạng thái.
4. [ ] Typecheck/build và test hành vi liên quan chạy trên trạng thái cuối, có kết quả thật và ghi rõ phần chưa chạy.
5. [ ] Auth kiểm provider/domain/session; Rules và Functions có test khách, đúng user, sai user và input không hợp lệ.
6. [ ] Frontend/Pages không chứa secret; `base`, asset, deep-link và workflow đúng; deploy chỉ sau ủy quyền.
7. [ ] Executor có cách ly, timeout/hủy/quota/giới hạn tài nguyên; thử cả compile error, runtime error và output không tin cậy.
8. [ ] Browser smoke test desktop/mobile và luồng lỗi có bằng chứng; báo giới hạn emulator/production, dừng runtime tự mở.

## Nguồn chính hãng tra khi tới nhánh

- [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/)
- [Firebase API keys và ranh giới phân quyền](https://firebase.google.com/docs/projects/api-keys)
- [Emulator Suite: yêu cầu và cấu hình](https://firebase.google.com/docs/emulator-suite/install_and_configure)
- [Firebase Security Rules testing](https://firebase.google.com/docs/rules/unit-tests)
- [Functions runtime management](https://firebase.google.com/docs/functions/manage-functions)
- [Vite static deployment / GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages)

Phiên bản yêu cầu runtime có thể thay đổi: đối chiếu tài liệu hiện hành với phiên bản đã khóa trước khi chạy; các liên kết này không khẳng định dự án đã tích hợp hay đã vượt kiểm thử.

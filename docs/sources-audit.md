# Kiểm toán nguồn môn 502047

## Kết luận và phạm vi

Đã kiểm kê chỉ-đọc hai thư mục nguồn `../Lý thuyết` và `../Thực hành`
(đường dẫn tính từ `course-web/`), không sửa/xóa bản gốc và không giải nén ZIP.
`Thực hành` hiện không có tệp. Chỉ dữ liệu tổng hợp và trích dẫn rất ngắn được
ghi trong báo cáo này; nguồn, manifest chi tiết và text thô nằm ở `private/`,
đã được `.gitignore` loại trừ. Chưa có tài liệu nào được duyệt để phát hành lại.

**Đặc biệt:** 38 PDF/791 trang không có text trích được bằng `fitz`. Các tệp
`page-*.txt` vẫn tồn tại để giữ định vị nhưng rỗng. Không dùng kết quả này để
kết luận PDF trống, sạch dữ liệu cá nhân, hay không chứa nội dung thi. Không chạy
OCR, không cài công cụ và không lấy nội dung qua công cụ đọc ảnh. Báo cáo chỉ
dùng bằng chứng text từ slide đã trích, không suy đoán nội dung PDF theo tên tệp.

## Kết quả kiểm kê tái lập

Chạy từ thư mục môn học:

```powershell
python course-web/scripts/inventory.py
```

Nguồn kiểm tra: `private/inventory.json`, trường `summary`, `files`,
`duplicate_groups`; bảng tra định vị: `private/source-index.json`.

| Hạng mục | Kết quả |
| --- | ---: |
| Tệp nguồn trong hai thư mục cho phép | 73 |
| PDF | 38 |
| PPTX | 33 |
| PPT cũ | 1 |
| ZIP | 1 |
| Nội dung tệp duy nhất theo SHA-256 | 63 |
| Nhóm trùng hoàn toàn / bản sao dư | 10 / 10 |
| Trang PDF duy nhất | 791 |
| Slide duy nhất, gồm cả bản thường và trực tuyến | 1.560 |
| Đơn vị text xuất ra sau khử trùng | 2.351 |
| Đơn vị không có text | 791 (toàn bộ trang PDF) |
| Thành viên ZIP được kiểm kê | 24 |
| Lỗi xử lý tệp trong lần chạy cuối | 0 |

10 nhóm trùng đều là slide `_TrucTuyen` chương 1–10 nằm trong hai thư mục tải
Elib. PPTX có 23 nội dung duy nhất: 13 bản thường chương 1–13 và 10 bản trực
tuyến chương 1–10. Cộng chương 0 `.ppt` là 24 bài trình chiếu duy nhất.
Không gộp bản thường với bản trực tuyến: SHA-256 khác nhau, số slide có thể khác.

ZIP chỉ đọc central directory (tên, kích thước, CRC32, cờ mã hóa); không đọc nội
dung thành viên. Không khẳng định thành viên ZIP trùng SHA-256 với tệp bên ngoài,
và không tính thành viên là tệp nguồn riêng trong 73 tệp.

## Chuỗi nguồn và giới hạn kỹ thuật

- Manifest lưu SHA-256 đầy đủ của từng tệp nguồn. `source_id` dùng tiền tố
  `sha256-` và 16 ký tự đầu để đặt thư mục text; kiểm tra hash đầy đủ trong manifest
  khi đối chiếu. Bản sao cùng hash dùng chung text, nhưng vẫn có mục nguồn riêng.
- PDF: dùng `fitz`, mỗi trang một text; không OCR. Kiểm tra text-only cho trang 1
  của `502047.pdf` cho kết quả không font, không ảnh raster, không text và có
  lệnh vẽ vector. Điều này giải thích giới hạn trích của trang đó, không phải
  bằng chứng nội dung chữ trên trang.
- PPTX: `zipfile` + XML stdlib, thứ tự từ `presentation.xml`/relationships;
  ghi số slide và tên XML part. Chỉ lấy text slide, không notes, ảnh hay đối tượng
  nhúng. Mở container PPTX để đọc XML không phải giải nén ZIP nguồn ra đĩa.
- PPT chương 0: bộ đọc OLE/persist-directory chỉ-đọc bằng stdlib, lấy text trong
  slide theo danh sách tham chiếu. Đã thu được 9 slide không rỗng. Đây là best-effort,
  không khẳng định tương đương hiển thị PowerPoint; không chạy Office/COM/macro.
- Chỉ duyệt hai root nguồn, không theo symlink; loại thư mục tên `private`,
  `course-web`, `.git`, `node_modules`, `__pycache__`. Không đụng `content/`, app,
  `public/` hoặc tệp nguồn.

## Đối chiếu môn và đánh giá có bằng chứng

Nguồn dưới đây thuộc bộ Elib đã tải, không thay thế thông báo kỳ học hiện hành.
Tên tệp chương 0: `502047_NhapmonHedieuhanh_Chuong0.ppt`.

- **Mã và tên môn:** slide 2 ghi “Course code: 502047” và
  “Course name: Introduction To Operating Systems”. Slide 2 cũng ghi 4 tín chỉ,
  45 giờ lý thuyết, 30 giờ lab, 120 giờ tự học. Đây là số liệu theo slide, chưa
  đối chiếu được với text đề cương PDF.
- **Khung nội dung:** slide 3 nêu “Process, interprocess communication, scheduling,
  synchronization, deadlock”; slide 4 liệt kê chương 1–13. Đây là khung học,
  **không phải phạm vi giữa kỳ/cuối kỳ**.
- **Giữa kỳ:** slide 6 ghi “Midterm: 20% (Multi-choice test)”.
- **Thi:** slide 6 ghi “Exam: 50% (Multi-choice test)”. Cùng slide ghi đánh giá
  lớp 10%, LAB 20%. Không suy diễn rằng tỷ trọng này chắc chắn còn áp dụng.
- **Chưa có bằng chứng text chính thức:** chương nào nằm trong giữa/cuối kỳ,
  số câu, thời lượng, thi trên máy, quy tắc chấm. Thông tin thi trên máy do người
  dùng cung cấp phải giữ nhãn đó; cấu hình đề luyện là mô phỏng.
- **Đề cương `Lý thuyết/Elib/502047.pdf`:** đã hash và đếm 21 trang, nhưng cả
  21 text rỗng. Không có trích dẫn nội dung PDF đủ điều kiện trong audit text-only
  này; cần người có thẩm quyền đối chiếu bản gốc trước khi xác nhận phạm vi thi.
- Các PDF Studocu có tên liên quan giữa/cuối kỳ chỉ là đầu mối tham khảo, chưa
  xác minh nguồn ban hành, niên khóa, nội dung hoặc đáp án; không dùng tên tệp để
  chuyển thành phạm vi thi chính thức.

Định vị text chương 0 cho các nhận định trên:
`private/extracted/sha256-d5c9791e34fb419c/slide-002.txt`,
`slide-003.txt`, `slide-004.txt`, `slide-006.txt`.

## Bản đồ chương và đường dẫn cho người biên tập

Các tệp bản thường bên dưới nằm trong thư mục Elib tải về đuôi
`20261220_041701_998`. Tên đầy đủ là
`502047_NhapmonHedieuhanh_Chuong<N>.pptx` (riêng chương 0 là `.ppt`).
Đường dẫn text tính từ `course-web/`; mọi số trang/slide là **1-based**.
Trích ngắn cột chủ đề được kiểm tra ở slide 1; khung chương 0 ở slide 4.

| Chương | Chủ đề/trích ngắn từ slide | Số slide | Thư mục text trong `private/extracted/` |
| --- | --- | ---: | --- |
| 0 | “ABOUT THIS COURSE” (slide 2) | 9 | `sha256-d5c9791e34fb419c/` |
| 1 | “Chương 1: Mở đầu” | 76 | `sha256-af8e1203f766d17e/` |
| 2 | “Chương 2: Thành phần của HĐH” | 61 | `sha256-6af4617b89e737c5/` |
| 3 | “Chương 3: Tiến trình và liên lạc” | 75 | `sha256-44298a2a343a61e3/` |
| 4 | “Chương 4: Tiểu trình và Đồng thời” | 64 | `sha256-5e3783ce071062cd/` |
| 5 | “Chương 5: Định thời CPU” | 80 | `sha256-b99fc209be40695f/` |
| 6 | “Chương 6: Đồng bộ hoá giữa các tiến trình” | 62 | `sha256-90bf651687bc75e1/` |
| 7 | “Chương 7: Các bài toán đồng bộ” | 46 | `sha256-b5085bffd8b94b2f/` |
| 8 | “Chương 8: Tắc nghẽn” | 44 | `sha256-236087f310008395/` |
| 9 | “Chương 9: Bộ nhớ chính” | 68 | `sha256-3d518b222fe34751/` |
| 10 | “Chương 10: Bộ nhớ ảo” | 87 | `sha256-57c510ced42f2fab/` |
| 11 | “Chương 11: Lưu trữ thứ cấp” | 48 | `sha256-cad02d49729361d4/` |
| 12 | “Chương 12: Hệ thống nhập xuất” | 52 | `sha256-743e61cca4b18f7e/` |
| 13 | “Chương 13: Hệ thống tập tin” | 121 | `sha256-d548d80a5c9b761b/` |

Ví dụ: chương 8 slide 3 ở
`private/extracted/sha256-236087f310008395/slide-003.txt`, có outline gồm
“Deadlock Prevention”, “Deadlock Avoidance”, “Deadlock Detection”.
Không suy ra toàn bộ các mục đó đều nằm trong kỳ thi.

Đề cương: `private/extracted/sha256-8a46950f6bf7595c/page-001.txt` đến
`page-021.txt` (**định vị rỗng, chưa có text đọc**). Các bản trực tuyến tra chính
xác trong `private/source-index.json`; không dùng số slide bản thường để dẫn
bản trực tuyến.

## Cách ly dữ liệu cá nhân và quyền sử dụng

1. **Hai PDF báo cáo sinh viên:** đặt `release_decision: quarantine` theo dấu hiệu
   tên tệp báo cáo; không trích nội dung, tên người học, mã số, điểm hay danh sách
   thành viên vào docs/app. Vì không có text, chưa thể xác nhận trực tiếp PII;
   đây là cách ly phòng ngừa, không phải kết luận đã quét sạch. Tra mục
   `student-report-quarantine` trong manifest riêng tư, không chép danh tính ở đây.
2. **Toàn bộ 37 PDF Studocu:** nguồn bên thứ ba chưa xác minh; khả năng có
   watermark, thông tin người tải, báo cáo hay đáp án chưa được kiểm chứng.
   Giữ riêng, không phát hành lại, không đưa nguyên bản vào ngân hàng câu hỏi.
   Tất cả PDF nhận cảnh báo `no-text-pii-review-inconclusive`.
3. **10 bản trực tuyến duy nhất:** bộ dò text nhận dạng email (20 tệp nếu tính cả
   bản sao). Có thể là liên hệ giảng viên; cờ cảnh báo không khẳng định là PII
   sinh viên. Không chép email vào docs hoặc nội dung public; cần duyệt người thật.
4. **Slide có hạn chế phát hành lại:** chương 1 bản thường slide 2 ghi
   “không được phát hành lại hay thay đổi nội dung slide nếu chưa có sự đồng ý
   của tác giả”. Chỉ dẫn ngắn để đối chiếu; không public toàn văn slide/text thô.
   Soạn nội dung diễn giải độc lập, giữ nguồn trỏ tệp/slide và xem xét quyền dùng.
5. Bộ dò email/MSSV/số tám chữ số chỉ là heuristic; PDF rỗng, ảnh, notes,
   metadata và ZIP chưa được kiểm tra PII đầy đủ. **Không có cờ không đồng nghĩa
   an toàn công bố.** Mọi nguồn mặc định private, kể cả nguồn Elib.

## Kiểm chứng và việc còn lại

- Script chạy xong exit code 0, 72 đường dẫn PDF/PPT/PPTX có định vị trích;
  1 ZIP chỉ kiểm kê. Bản trùng dùng chung thư mục text.
- Kiểm tra độc lập sau chạy: hash lại đủ 73 tệp khớp manifest; đủ 2.351 đường
  dẫn text tồn tại trong `private/extracted/`; 24 bài trình chiếu duy nhất không
  có slide text rỗng; xác nhận `.gitignore` đã có `private/`. Các assert đều qua.
- Không thay đổi source, app hay `content/`; không cài dependency, không dịch vụ
  ngoài, không giải nén archive, không commit/push.
- `private/README.md` mô tả định dạng, giới hạn và một ảnh chẩn đoán cũ còn giữ
  private theo yêu cầu không xóa. Ảnh đó không được dùng làm bằng chứng ở đây.
- Cần người phụ trách xác minh đề cương 21 trang/nguồn thông báo hiện hành cho
  phạm vi thi và hình thức thực tế; chưa thể cung cấp trích PDF bằng phương pháp
  text-only đã cho phép. Không tự nhận đã duyệt học thuật hay PII.

### English summary

Read-only inventory: 73 source files, 63 SHA-256-distinct files, 10 duplicate
groups; 791 PDF pages and 1,560 distinct presentation slides. ZIPs are listed,
never extracted. All 38 PDFs have no extractable text; the syllabus is indexed
but unreadable through the permitted text-only pipeline. Chapter 0 slide 6
states a 20% multiple-choice midterm and a 50% multiple-choice exam, but does not
establish chapter coverage, duration, question count, or computer delivery.
All raw material stays private; two apparent student reports are quarantined,
and all PDF PII checks remain inconclusive. Use the chapter map and private
source index above for exact text locators; do not redistribute source slides.

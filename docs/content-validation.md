# Kiểm chứng nội dung và rà soát bài tính

## Kết quả

Đã thêm `tests/content.test.ts`, chỉ đọc `content/*.json`, `src/types.ts`,
`src/engine.ts`, `docs/sources-audit.md` và bảng tra nguồn private khi có.
Không sửa nội dung, nguồn gốc, app hoặc cấu hình. Không truy cập mạng.

- `midterm.json`: 5 chương, 17 mục học, 31 câu (27 chọn đáp án, 4 nhập ngắn).
- `final.json`: 8 chương, 24 mục học, 40 câu (21 chọn đáp án, 19 nhập ngắn).
- Tổng: **13 chương, 41 mục học, 71 câu**, gồm **48 câu chọn đáp án** với
  **192 phương án đều có phản hồi**, và **23 câu nhập ngắn**.
- Chương 1–4 có 6 câu/chương; chương 5 có 7; chương 6–13 có 5 câu/chương.
  Cả 41 mục học có ít nhất một câu. Không có ID hoặc prompt trùng sau chuẩn hóa.
- **305 kiểm thử nội dung đạt**, gồm 84 kiểm tra nguồn private được chạy thật,
  không bị skip trong lần kiểm local này.
- Chạy toàn bộ suite tại thời điểm kiểm: **5 tệp / 396 kiểm thử đạt**.
  Các tệp kiểm thử khác có thể được phiên song song cập nhật sau thời điểm này.
- `npm.cmd run check`: đạt sau khi hoàn tất tệp kiểm thử.

Đây là kiểm schema, toàn vẹn tham chiếu, khả năng chấm đáp án và đối chiếu bài
tính có giới hạn. **Không phải phê duyệt học thuật của giảng viên, không xác nhận
phạm vi thi chính thức, và không cấp quyền phát hành lại tài liệu.**

## Cách chạy lại

Tại `course-web/`, PowerShell trên máy này cần gọi `npm.cmd` vì `npm.ps1` bị
execution policy chặn. Không cần đổi chính sách hệ thống.

```powershell
$env:CONTENT_REQUIRE_PRIVATE_SOURCES = '1'
npm.cmd test -- tests/content.test.ts
npm.cmd run check
npm.cmd test
```

Đặt `CONTENT_REQUIRE_PRIVATE_SOURCES=1` để audit local không vô tình bỏ qua
bảng tra nguồn. Khi chạy bản public/CI không có `private/source-index.json`,
không đặt biến này: 84 test private sẽ được báo **skipped**, không được tính là
đã xác minh nguồn local. Các kiểm từ audit công khai vẫn chạy. Nhánh không có
private được thiết kế để hoạt động như trên nhưng chưa thực nghiệm bằng cách
di chuyển/xóa nguồn private trong lượt này.

Lần chạy suite đầy đủ dùng `--reporter=basic` để giữ log ngắn, kết quả exit 0;
Vitest 3.2.7 cảnh báo reporter này deprecated. Đây chỉ là tùy chọn lệnh kiểm,
không thêm vào cấu hình; các lệnh mặc định phía trên không cần reporter đó.

## Những gì được kiểm tự động

1. **Cấu trúc:** pack chỉ có `chapters/questions`; đủ trường bắt buộc, không có
   trường lạ; các trường dạy học không rỗng. Với bộ nội dung hiện tại, mỗi section
   phải có công thức/quy tắc và các bước, dù interface cho phép thiếu.
2. **Định danh và liên kết:** ID dạng slug, không va chạm giữa chương/mục/câu;
   ID chương khớp số; câu trỏ chương trong cùng pack, section thuộc đúng chương;
   prerequisite trỏ chương/mục hiện có, không trỏ chương về sau. Chỉ chương mở
   đầu được ghi kiến thức phổ thông bằng văn xuôi. Danh sách prerequisite rỗng
   hợp lệ theo schema; không tự ép thêm yêu cầu tiên quyết chưa được biên soạn.
3. **Enum:** scope, priority 0–4, loại câu, interaction và source kind đúng tập
   cho phép. Scope hiện tại là quy ước biên tập tích lũy: chương 1–5 có
   `midterm/final`, 6–13 chỉ `final`; không diễn giải thành ranh giới thi thật.
4. **Đáp án:** mỗi câu choice có đúng bốn phương án, ID và nội dung không trùng,
   mỗi phương án có giải thích riêng; đúng một ID khớp đáp án; engine chấm đúng
   ID đúng và loại ID sai. Short không chứa choices, đáp án sau trim/NFC/uppercase
   không quá bốn Unicode code point. Engine thực tế phải chấp nhận đáp án lưu và
   không nhận đáp án rỗng.
5. **Trùng câu:** NFKC, chữ thường tiếng Việt, bỏ tiền tố `[Tự soạn…]`, gom dấu
   câu/ký hiệu/khoảng trắng. Không bỏ dấu tiếng Việt để tránh gộp nhầm từ khác.
   Đây là phát hiện trùng chuỗi chuẩn hóa, chưa phát hiện mọi câu diễn đạt lại
   cùng ý hoặc chứng minh chất lượng phương án nhiễu.
6. **Độ phủ biên tập:** đủ chương 1–13, không trùng số; ít nhất ba section và năm
   câu/chương; không mục học nào thiếu câu. Đủ chương không đồng nghĩa đủ mọi
   chủ đề trong slide hoặc đủ chương trình môn học.
7. **Nguồn công khai:** whitelist basename slide Elib bản thường chương 1–13;
   đọc giới hạn slide/source ID từ bảng chương trong `sources-audit.md`; phân
   tích mọi cụm `Slide/slide`, danh sách và khoảng; loại số 0, khoảng ngược,
   khoảng vô lý và slide vượt tệp. Locator chương phải chứa ID từng section.
   Các câu hiện tại đều phải giữ nhãn `authored`, không đổi thành đề thi gốc.
8. **Nguồn private khi có:** basename phải resolve không mơ hồ sang source ID
   đã audit, khớp số slide; không dùng nguồn quarantine; từng slide trích dẫn có
   index, số ký tự dương, không báo rỗng, tệp text đúng trong private và thực sự
   tồn tại/không trắng. Không chép text nguồn vào test/report, không tính lại
   hash hay thao tác trên bản gốc.
9. **Trạng thái review:** nội dung giữ rõ `chưa thẩm định độc lập`; test không
   tự nâng trạng thái thành duyệt học thuật.
10. **Regression bài tính:** 30 đáp án đã tính lại thủ công được giữ trong test
    dưới nhãn riêng, không gọi là certification. Nếu thay số hoặc giả thiết của
    đề, phải giải lại trước khi sửa literal kỳ vọng, không sao chép key mới.

Các helper còn có kiểm thử âm cho locator thiếu/sai và kiểm Unicode/prefix khi
chuẩn hóa prompt. Trong lượt viết test đã phát hiện một assertion quá chặt về
prerequisite bắt buộc không rỗng ở câu đầu chương 6; đã bỏ assertion vì interface
cho phép danh sách rỗng, **không sửa content để làm test xanh**.

## Rà soát thủ công: kết quả bài tính

Đã đọc toàn bộ prompt, key, lời giải và các bước của 71 câu; xem phản hồi cả 192
phương án. Tính lại 30 câu có dữ kiện định lượng/tham số, gồm toàn bộ 23 short.
Không phát hiện key số sai theo giả thiết đang ghi. Các phép tính quan trọng:

- `ch01-q-byte`: 1 byte = **8 bit**.
- `ch03-q-buffer`: vòng 8 ô **có quy ước chừa một ô** chứa **7 phần tử**; không
  áp dụng kết quả này cho mọi cách cài buffer.
- `ch04-q-amdahl`: phần tuần tự 0,5 ⇒ giới hạn **1/0,5 = 2**. Ví dụ bài học
  S=0,25, N=2 cho **1/(0,25+0,75/2) = 1,6**, không hứa hiệu năng thực tế.
- `ch05-q-metrics`: C=11, arrival=2, burst=4, first=5 ⇒ **T=9, W=5, R=3**.
  Công thức W=T−burst dùng đúng giả thiết không I/O và một burst.
- `ch05-q-fcfs`: **A[0,5), B[5,7), C[7,8)**; W=(0,4,5), trung bình **3**.
- `ch05-q-sjf`: không thu hồi ⇒ **A[0,5), C[5,6), B[6,8)**; W theo A,B,C là
  (0,5,3), trung bình **8/3**, không chạy C trước arrival.
- `ch05-q-rr-completion`: q=2, burst=(5,3,1), cùng đến 0 ⇒
  **A0–2, B2–4, C4–5, A5–7, B7–8, A8–9**; completion=(9,8,5),
  W=(4,5,4), R=(0,2,4). C không chiếm đủ q khi đã xong.
- `ch05-q-rr-boundary`: thêm arrival trước requeue ⇒ **A0–2, B2–3, A3–5**.
  Quy tắc tại biên là giả thiết của bài, không phải chuẩn duy nhất.
- Chương 6: lịch lost update cho **11**, không phải 12; semaphore có 3 quyền,
  hai wait thành công cho **1 quyền**; tín hiệu hoàn tất ban đầu **0** đúng.
- Chương 7: buffer rỗng bốn ô khởi tạo empty=**4**. Bài này dùng semaphore
  đếm nên chứa đủ N, không mâu thuẫn với vòng in/out chừa một ô ở chương 3.
- Chương 8: **4** điều kiện cần; Need=3−1=**2**. Với bài A xin thêm 1,
  Available thử cấp về 0 và Need A,B cùng là 1 ⇒ **unsafe, hoãn**, không kết
  luận deadlock hiện tại. Ví dụ safe trong bài học: Work **1→3→4→5** theo C,A,B.
- `ch09-q-physical-address`: 2050=2×1024+2, page 2→frame 5 ⇒ **5122**.
- S=10000, B=4096 ⇒ **3 trang**, thừa **2288 byte**. First-fit cho các lỗ
  100,500,200 và yêu cầu 180 chọn **500**, không chọn best-fit 200.
- `ch09-q-tlb-eat`: h=0,8, hit=10 ns, miss=20 ns ⇒ **12 ns**; đề đã bỏ chi
  phí tra TLB và không page fault nên không thêm chi phí đĩa.
- Chương 10, ba frame rỗng, chuỗi `1,2,3,1,4,2,5,1,2,3,4,5`:
  FIFO **10 fault** (`FFFHFHFFFFFF`), LRU **10** (`FFFHFFFFHFFF`),
  OPT **7** (`FFFHFHFHHFFH`), gồm nạp đầu. Đã lần theo từng thay thế; OPT
  hòa chọn số trang nhỏ hơn như đề. Working set của `1,2,1,3,2` có **3 trang**.
- Chương 11, đầu 50, hàng 10,90,20,70: FCFS **40+80+70+50=240**;
  SSTF **50→70→90→20→10**, tổng **120**, không có bước hòa;
  SCAN giảm tới 0 rồi dừng ở 90: **50+90=140**;
  C-SCAN tăng có tính vòng 99→0 và dừng ở 20: **49+99+20=168**.
- Chương 13: record 7 dài 100, chỉ số từ 0 ⇒ offset **700**;
  quyền rw-/r--/--- ⇒ **640**; 10000 byte, block dữ liệu 4096 ⇒ **3 block**.
  Ví dụ cấp liên tục start=40, LA=5000 ⇒ q=1, d=904 ⇒ **block 41, offset 904**.

## Vấn đề và giới hạn cần giữ khi bàn giao

Không có lỗi key số xác nhận cần sửa trong content ở lượt này. Những việc sau
vẫn **chưa được giải quyết bởi test xanh**:

- **Phê duyệt học thuật:** đây là AI tự rà lại từ dữ kiện và kiến thức nền, không
  phải giảng viên hay một người duyệt học thuật độc lập. Chưa thử học với người
  học thật, chưa đánh giá độ khó/công bằng hoặc đầy đủ phương án nhiễu.
- **Nguồn có tồn tại chưa chứng minh hỗ trợ mọi câu chữ:** kiểm tự động xác minh
  định vị và text, không hiểu hình/notes, không chứng minh semantic entailment,
  không tái kiểm hash nguồn gốc và không quyết định quyền công bố. Audit gốc
  vẫn có giới hạn PDF không trích được text; không biến locator rỗng thành bằng
  chứng hoặc đưa PDF Studocu chưa kiểm chứng vào whitelist.
- **Phạm vi:** đủ 13 chương trong ngân hàng không phải đầy đủ môn. Các phần mở
  rộng CPU scheduling, lưu trữ, I/O hoặc hệ thống tập tin có thể thiếu; các pack
  đã tự ghi phạm vi chọn lọc. Chưa xác nhận chương thi, số câu hoặc thời lượng.
- **Mô hình bài:** giữ nguyên giả thiết q/boundary của RR, biên/hướng/dừng và
  tính vòng về của SCAN/C-SCAN, frame ban đầu rỗng, chi phí TLB và metadata bị
  bỏ qua. Gỡ những giả thiết này có thể làm một key đúng trở nên mơ hồ.
- **Diễn đạt phụ, chưa ảnh hưởng key:** `ch07-readers` nói read_count là số reader
  đang tham gia đọc. Với pseudocode ưu tiên reader tiêu chuẩn, reader đầu có thể
  đã tăng bộ đếm rồi còn bị chặn ở rw_mutex khi writer đang ghi; vì thế không
  nên diễn giải read_count như số reader đang thực hiện lệnh đọc tại mọi vi thời
  điểm. Các ví dụ và câu hỏi hiện tại không dựa vào trạng thái chuyển tiếp này.
  Người biên tập có thể làm rõ nếu mở rộng bài sang trace từng thao tác.

Theo quyền sở hữu nhiệm vụ con, chỉ tạo hai tệp `tests/content.test.ts` và
`docs/content-validation.md`. Không cập nhật `docs/handoff.md`; phiên chính cần
tổng hợp số kiểm thử mới nhất và những giới hạn trên vào bàn giao chung.

## English summary

Added 305 content checks covering 13 chapters, 41 sections, 71 questions
(48 four-option questions with 192 nonempty option explanations; 23 short
answers), identifiers, references, enums, normalized duplicate prompts,
section coverage, grading compatibility and provenance. All 84 optional local
source-index checks ran and passed; public-only CI must label them skipped,
not source-verified. Thirty parameter-based answers were independently
hand-recomputed for this pass and pinned as regression expectations; no
incorrect numerical answer key was found under the stated assumptions.
Full suite at verification time: 5 files / 396 tests passed; TypeScript check
passed. A minor reader-count transitional-state wording caveat remains for
editorial review. Schema success and AI self-review are not independent academic
approval, official exam-coverage confirmation or redistribution permission.

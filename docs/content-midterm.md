# Nội dung giữa kỳ: biên soạn từ nguồn local

## Kết quả và ranh giới

- Tệp nội dung: `content/midterm.json`, theo `ContentPack` trong `src/types.ts`.
- 5 chương `ch01`–`ch05`, 17 mục học, 31 câu tự soạn: 27 câu chọn một trong 4 đáp án và 4 câu nhập ngắn. Đáp án nhập ngắn lần lượt là `8`, `7`, `2`, `3`, đều không quá 4 ký tự.
- Tên chương đối chiếu slide 1: **Mở đầu**; **Thành phần của HĐH**; **Tiến trình và liên lạc**; **Tiểu trình và Đồng thời**; **Định thời CPU**. Đặc biệt không đổi chương 4 thành đồng bộ hóa hay chương 5 thành quản lý bộ nhớ.
- Gắn `scopes: ['midterm', 'final']` theo yêu cầu biên soạn để ôn tích lũy. **Ranh giới giữa kỳ chương 1–5 là tạm thời, cần giảng viên/đề cương chính thức xác nhận.** Cờ scope không chứng minh phạm vi thi thật. Chưa xác nhận số câu, thời lượng, phân bố điểm hoặc dạng đề chính thức.
- Đây là gói nền tảng có chọn lọc, không tuyên bố bao phủ mọi slide. Chưa đưa các phần mở rộng của chương 5 như đa bộ xử lý, thời gian thực và ví dụ bộ lập lịch HĐH vào câu hỏi của gói này.
- `priority` là mức ưu tiên ôn tập do người biên soạn đặt (0 học trước, các số sau bổ sung), không phải thống kê tần suất thi. Mọi câu có sectionId và prerequisites là ID mục học hợp lệ. Prerequisites của chương đầu là kiến thức phổ thông diễn đạt bằng chữ; các chương sau dùng ID mục học trước.

## Nguồn đã thật sự đọc

Đọc XML văn bản trong PPTX bằng thư viện chuẩn Python `zipfile` và `xml.etree.ElementTree`, không sửa bản gốc, không cài công cụ. Chọn đúng thư mục local có hậu tố **`20261220_041701_998`**, dùng các bản **không** có hậu tố `_TrucTuyen`:

1. `502047_NhapmonHedieuhanh_Chuong1.pptx`: slide 1–76; nội dung sử dụng tập trung slide 6–17, 23–27, 30–36, 42–44.
2. `502047_NhapmonHedieuhanh_Chuong2.pptx`: slide 1–61; sử dụng tập trung slide 5–20, 26, 29–35, 37, 39–47.
3. `502047_NhapmonHedieuhanh_Chuong3.pptx`: slide 1–75; sử dụng tập trung slide 5–18, 21–27, 30–42, 49–51.
4. `502047_NhapmonHedieuhanh_Chuong4.pptx`: slide 1–64; sử dụng tập trung slide 5–23, 26, 30, 34–39, 54–57, 60.
5. `502047_NhapmonHedieuhanh_Chuong5.pptx`: slide 1–80; sử dụng tập trung slide 5, 7–32.

Các số trên chỉ là số slide trong **năm tệp đã mở**, không phải kiểm đếm toàn bộ kho tài liệu. Lần đọc đầu in tối đa 1.000 ký tự văn bản mỗi slide; các đoạn dùng trực tiếp được đối chiếu với vị trí slide tương ứng. Số slide là số `slideN.xml` theo thứ tự tài liệu, bắt đầu từ 1, **không** dùng số trang footer cũ của giáo trình. Đọc XML không đồng nghĩa đã kiểm tra mọi hình, hoạt ảnh hoặc ghi chú giảng viên. Các khái niệm phần riêng của luồng còn đối chiếu văn bản slide 60 chương 4, không chỉ dựa vào hình ở slide 6.

Không cần dùng PDF Studocu trong lượt này; không tuyên bố đã đối chiếu đề PDF hoặc có câu nguyên bản từ đề. Không dùng báo cáo sinh viên, tên sinh viên hoặc dữ liệu học tập cá nhân. Không đưa PPTX/PDF hoặc bản trích xuất thô vào nội dung công khai.

## Quy ước nguồn và tính nguyên gốc

- Mỗi chương có `sources` trỏ basename và các slide gắn với từng section. Schema hiện tại không có trường nguồn trên section nên locator của chương ghi cả ID section tương ứng.
- `kind: adapted` ở nguồn chương: diễn giải lại kiến thức, không sao chép nguyên văn slide. Ví von, tình huống và bảng số trong bài học do người biên soạn tạo.
- **Tất cả 31 câu là `kind: authored`**: câu hỏi, phương án nhiễu, lời giải và ví dụ tự soạn dựa trên kiến thức nguồn; không gọi là câu thi gốc hay đáp án giảng viên. Locator ghi đúng slide kiến thức làm căn cứ và nói rõ phần tự soạn.
- Không có mục `kind: original` trong pack. Phản hồi riêng cho từng lựa chọn chỉ ra lỗi tư duy cụ thể; đáp án choice dùng ID ngữ nghĩa, không dùng vị trí a/b/c/d hay số thứ tự.
- Trạng thái review đúng mức: **“Biên soạn và tự đối chiếu ...; chưa thẩm định độc lập”**. Kiểm schema và tự tính lại không phải thẩm định chuyên gia.

## Bản đồ học trước khi tính

- Chương 1: vai trò → ngắt/quyền hạn → lưu trữ và đơn vị.
- Chương 2: dịch vụ/giao diện → API/system call và linker/loader → cấu trúc và policy/mechanism.
- Chương 3: trạng thái tiến trình → PCB/vòng đời → IPC và quy ước vòng đệm.
- Chương 4: phần chung/riêng của luồng → concurrency/parallelism và Amdahl → ánh xạ U/K → pool/join.
- Chương 5: số đo và thu hồi → FCFS/SJF → RR → ưu tiên và aging.

Mỗi section có giải thích khái niệm, ví von, ví dụ, công thức hoặc quy tắc, bước làm, lỗi thường gặp và câu tự kiểm. Các interaction chỉ dùng enum hợp lệ của schema: `process`, `cpu`, `race`; không khẳng định renderer đã cung cấp tương tác hoàn chỉnh. Những mục thuần lý thuyết không gán interaction giả.

## Kiểm toán tự giải CPU

Mọi dữ liệu dưới đây **tự soạn**, không trích làm đề gốc. Ký hiệu đoạn `[s,e)` có độ dài `e−s`. Tất cả dùng một CPU, một burst/tiến trình, không I/O, bỏ qua phí chuyển ngữ cảnh. `A` trong công thức là arrival; tên tiến trình A là nhãn khác, tránh nhầm khi thay số. `T=C−arrival`; `W=T−burst`; `R=first_start−arrival`. Công thức waiting rút gọn chỉ dùng dưới các giả thiết đó.

### FCFS — `ch05-q-fcfs`

Dữ liệu: A(0,5), B(1,2), C(2,1), cặp số là (arrival, burst). Không thu hồi; thứ tự đến không hòa.

Lịch: A[0,5), B[5,7), C[7,8).

- Completion A,B,C: 5,7,8.
- Turnaround: 5,6,6.
- Waiting theo `start−arrival`: 0,4,5; theo `C−arrival−burst` cũng là 0,4,5.
- Waiting trung bình: `(0+4+5)/3 = 3`.
- Kiểm tổng CPU: 5+2+1=8, bằng trục 0–8; không chạy trước arrival.

### SJF không thu hồi — `ch05-q-sjf`

Cùng dữ liệu FCFS. Hòa burst nếu có thì arrival sớm trước, rồi tên A,B,C. Chỉ chọn trong các việc đã đến khi CPU rảnh.

Lúc 0 chỉ A đã đến, không chờ C hoặc thu hồi A ở lúc 1. Lúc 5 có B burst 2 và C burst 1 nên chọn C.

Lịch: A[0,5), C[5,6), B[6,8).

- Completion theo thứ tự A,B,C: 5,8,6.
- Turnaround: 5,7,4.
- Waiting: 0,5,3; trung bình `8/3` (không làm tròn thành số nguyên).
- Vì không thu hồi, response cũng là 0,5,3.
- Kiểm tổng CPU: 5+1+2=8; kiểm `W+burst=T` từng tiến trình.

Không chép kết quả ví dụ slide 17 chương 5: phần trích văn bản ở đó chứa bảng arrival và con số waiting trung bình mà chỉ trích chữ chưa đủ xác minh đầy đủ biểu đồ. Pack dùng bộ số mới nêu rõ điều kiện thay vì tự gán đáp án của slide cho giả thiết khác. Không mở rộng kết luận “SJF tối ưu” sang mọi tập arrival, mục tiêu hoặc dự đoán burst.

### RR tất cả cùng đến — `ch05-q-rr-completion`

Dữ liệu A,B,C đến 0, vào FIFO theo A→B→C, burst 5,3,1; q=2.

Lịch: A[0,2), B[2,4), C[4,5), A[5,7), B[7,8), A[8,9).

- Remaining A sau các lượt: 3,1,0; B: 1,0; C: 0.
- Completion A,B,C: 9,8,5; turnaround cũng là 9,8,5 vì arrival đều 0.
- Waiting: 4,5,4; trung bình `13/3`.
- Response: 0,2,4; trung bình 2.
- Tổng burst: 5+3+1=9, khớp trục 0–9. Không cấp C đủ q=2 khi nó chỉ cần 1.

### RR đến đúng biên — `ch05-q-rr-boundary`

Dữ liệu A(0,4), B(2,1), q=2. Quy ước **tự đặt rõ trong đề**: ở cùng thời điểm hết quantum, đưa arrival mới vào hàng trước khi đưa việc chưa xong trở lại cuối hàng. Không tuyên bố đây là quy tắc duy nhất của mọi hệ thống hay nguyên văn slide.

Lịch: A[0,2), B[2,3), A[3,5). Completion A,B=5,3; T=5,1; W=1,0; R=0,0. Tổng burst=5, khớp trục 0–5. Nếu dùng quy ước biên khác, lịch có thể khác, nên không được bỏ quy ước khỏi prompt khi tái sử dụng câu này.

## Kiểm chứng và giới hạn

Kiểm tra bằng Python: parse JSON, đúng tập trường và kiểu theo interface, ID duy nhất, 5 chương đúng số, mỗi chương ít nhất 3 section và 5–7 câu, tổng ít nhất 30; sectionId/prerequisites tồn tại; mỗi choice có đúng 4 lựa chọn có feedback và answer trỏ đúng ID; short đáp án tối đa 4 ký tự; scope/priority/source kind/interaction đúng enum. Kiểm vị trí nguồn tồn tại trong PPTX và tự mô phỏng lịch FCFS/SJF/RR để đối chiếu các số ở trên. Các kiểm tra đó không thay thế đánh giá sư phạm hoặc thẩm định học thuật độc lập.

Lệnh kiểm nhanh, chạy từ `course-web/` với Python đã có sẵn:

```powershell
python -X utf8 -c "import json,pathlib; p=json.loads(pathlib.Path('content/midterm.json').read_text(encoding='utf-8')); print('chapters',len(p['chapters']),'sections',sum(len(c['sections']) for c in p['chapters']),'questions',len(p['questions'])); print('short',sum(q['type']=='short' for q in p['questions']))"
```

Chưa làm: giảng viên xác nhận ranh giới thi, người thứ hai thẩm định nội dung, kiểm khả năng diễn đạt bằng thử học thực tế; tích hợp app/renderer hoặc backend nằm ngoài nhiệm vụ này. Không sửa `docs/handoff.md` vì nhiệm vụ con chỉ cho phép hai tệp; báo cáo này là bằng chứng để phiên chính tổng hợp bàn giao.

## English handoff summary

Five source-aligned chapters (1–5), 17 lesson sections and 31 newly authored questions (27 four-option choices, 4 short numerical answers). Chapter 4 is Threads and Concurrency; chapter 5 is CPU Scheduling. Midterm coverage is provisional and must be confirmed. Lesson references are adapted; all question references are authored from the cited slide concepts, never presented as original exam questions. FCFS, nonpreemptive SJF and RR examples use explicit assumptions and independently recomputed timelines within this authoring pass; this is self-checking, **not independent academic review**. Only `content/midterm.json` and this report are in scope; no app/backend or original source changes.

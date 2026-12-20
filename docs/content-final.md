# Nội dung ôn cuối kỳ NMHĐH — bản tự soạn từ nguồn local

## Trạng thái và giới hạn sử dụng

**Biên soạn và tự đối chiếu với slide local; chưa thẩm định độc lập.** Kiểm tra JSON, liên kết ID và tự tính lại đáp án không thay thế việc giảng viên hoặc người có chuyên môn thẩm định.

- Đầu ra nội dung: `content/final.json`, đúng hình dạng `ContentPack` trong `src/types.ts`: `chapters` và `questions`.
- Có **8 chương ch06–ch13, 24 lesson section, 40 câu hỏi**; mỗi chương 3 section và 5 câu. Có **19 câu short** với đáp án chuẩn dài tối đa 4 ký tự và **21 câu choice**, mỗi câu đúng 4 phương án có ID ngữ nghĩa và feedback riêng.
- Mọi chương/câu đều có `scopes: ["final"]`. Đây là **phân nhóm ôn tập tạm thời**, không phải xác nhận chính thức rằng thi cuối kỳ bao trùm ch06–ch13. Chưa xác nhận điểm bắt đầu/kết thúc, chương được bỏ, trọng số, số câu hoặc thời lượng thi. Priority là gợi ý thứ tự học do người biên soạn đặt, không phải xác suất ra thi.
- Toàn bộ văn bản, ví dụ và câu hỏi được ghi `kind: "authored"`: **tự soạn để giải thích kiến thức từ slide, không phải đề gốc**, không tuyên bố đã duyệt học thuật. Tính toán mới không được gán thành bài nguyên bản của giảng viên.
- Chỉ tạo JSON nội dung và tài liệu này; không thay đổi app/backend, không sửa nguồn, không sao chép PPTX/PDF vào public, không sử dụng tên sinh viên hay bài báo cáo.
- Chưa dùng PDF ôn cuối kỳ để xác nhận phạm vi. Không suy diễn ranh giới thi từ việc một chương có trong bộ slide.

## Nguồn và quy tắc định vị

Đọc trực tiếp archive PPTX bằng Python `zipfile` và XML, từ thư mục Elib có hậu tố **`20261220_041701_998`**, không lấy nhầm bộ `042601_197` hoặc bản `_TrucTuyen`. Chỉ trích văn bản giới hạn ra stdout phục vụ biên soạn, không sửa hay giải nén đè lên nguồn.

Mỗi locator dùng **số thứ tự slide thực trong file**, tính cả trang tiêu đề và bản quyền, không phải số trang in nhỏ trên mẫu slide. Đã kiểm `presentation.xml` cùng quan hệ của nó: thứ tự trình chiếu trùng `slide1.xml`, `slide2.xml`, … trong cả tám file. SourceRef chỉ lưu basename và locator, không công khai đường dẫn cá nhân. `LessonSection` không có trường sources trong types hiện hành; nguồn từng section được ánh xạ cụ thể trong `Chapter.sources[].locator`. Mỗi câu có SourceRef riêng.

- `502047_NhapmonHedieuhanh_Chuong6.pptx` — 62 slide; tiêu đề **Đồng bộ hoá giữa các tiến trình**. Race/vùng găng: 5–9; mutex: 33–34; semaphore: 35–42. Đã đối chiếu cả khác biệt bộ đếm vé không âm với cài đặt có giá trị âm và hàng đợi ở 39–41.
- `502047_NhapmonHedieuhanh_Chuong7.pptx` — 46 slide; **Các bài toán đồng bộ**. Buffer: 5–7; readers–writers: 8–12; triết gia: 13–17. Giải pháp thứ tự tài nguyên dùng thêm chương 8 slide 16 và được dẫn rõ.
- `502047_NhapmonHedieuhanh_Chuong8.pptx` — 44 slide; **Tắc nghẽn**. Bốn điều kiện: 7; đồ thị/chu trình: 8–12; phòng ngừa: 14–16; safe/unsafe: 18–20; Banker: 26–29; phát hiện/khôi phục: 33–43.
- `502047_NhapmonHedieuhanh_Chuong9.pptx` — 68 slide; **Bộ nhớ chính**. Base/limit và ánh xạ: 6–14, 17–19; cấp phát/phân mảnh: 20–23; paging/dịch địa chỉ: 24–29; TLB: 31–35. Không dùng các phát biểu kiến trúc máy phụ thuộc thời điểm ở cuối bộ slide làm kiến thức tổng quát.
- `502047_NhapmonHedieuhanh_Chuong10.pptx` — 87 slide; **Bộ nhớ ảo**. Demand paging/fault: 11–24; thay trang: 29–41; thrashing/working set: 56–63. Chuỗi tự soạn khác với chuỗi ví dụ ở slide 36.
- `502047_NhapmonHedieuhanh_Chuong11.pptx` — 48 slide; **Lưu trữ thứ cấp**. HDD/NVM: 5–12; điều phối: 18–27. LOOK được đưa vào như đối chiếu khái niệm tự soạn để tránh nhầm SCAN dừng ở yêu cầu cuối với SCAN đi tới biên, không gán thành một câu nguyên bản của slide.
- `502047_NhapmonHedieuhanh_Chuong12.pptx` — 52 slide; **Hệ thống nhập xuất**. Polling/ngắt: 12–16; DMA: 18–19; mode I/O: 27–28; buffer/cache/spool: 30, 33.
- `502047_NhapmonHedieuhanh_Chuong13.pptx` — 121 slide; **Hệ thống tập tin**. Nội dung giao diện tập tin/thư mục/quyền ở 5–42. **Trong chính file này**, slide 46 bắt đầu phần mang tiêu đề “Chapter 14: File System Implementation”, và slide 95 bắt đầu “Chapter 15: File System Internals”. Chỉ lấy khái niệm cấp phát block và bitmap căn bản ở 59–77, ghi rõ phần gộp trong nguồn; không tạo chương 14/15 giả hoặc đổi tên chương 13 thành tên phần gộp.

Tên chương và số chương lấy từ slide tiêu đề thực tế, không áp số chương của tài liệu khác hoặc của bản giáo trình quốc tế lên bài giảng local.

## Thiết kế bài học và chống hiểu nhầm

Mỗi section đều có giải thích thành câu đầy đủ (`text`), liên tưởng đời thường (`analogy`), ví dụ số/tình huống (`example`), công thức được giải nghĩa (`formula`), thuật ngữ (`terms`), các bước xử lý (`steps`), lỗi hay gặp (`pitfall`), câu tự kiểm có gợi ý đáp án (`check`) và một giá trị `interaction` hợp lệ theo types. Interaction chỉ là **nhãn nội dung dành cho app**, chưa phải tuyên bố đã xây hoặc kiểm thử mô phỏng tương tác.

Những phân biệt được giữ rõ:

- Race condition có thể xảy ra khi chuyển luồng trên một CPU; một dòng tăng biến chưa chắc nguyên tử. Muốn bảo vệ cập nhật phải dùng cùng khoá và bao trọn đọc–tính–ghi.
- Mutual exclusion, progress và bounded waiting không đồng nghĩa. Mutex thực tế không phải lúc nào cũng quay vòng như spinlock.
- Semaphore để độc quyền khởi tạo 1; đợi sự kiện đầu tiên thường khởi tạo 0; số quyền nhiều tài nguyên khởi tạo theo tài nguyên. Không trộn mô hình vé không âm với giá trị âm của một cài đặt hàng đợi.
- Với buffer, công thức `empty + full = N` chỉ được dùng tại trạng thái không có quyền đang giữ dở. Không giữ mutex của kệ khi chờ món/ô trống theo lời giải được trình bày.
- Bốn điều kiện deadlock là điều kiện **cần đồng thời** trong mô hình; chu trình của đồ thị nhiều bản sao chưa đủ chứng minh deadlock. Chờ mãi một bên trong lúc bên khác vẫn tiến triển có thể là starvation.
- Unsafe không phải deadlock. Banker kiểm theo nhu cầu tối đa đã khai báo; Need không phải Request hiện tại. Khi mô phỏng một tiến trình hoàn tất, cộng **Allocation**, không cộng Max, vào Work. Đủ Available vẫn cần phép kiểm safe sau thử cấp.
- Paging giữ nguyên offset và tra số frame; TLB miss không đồng nghĩa page fault. Làm tròn số trang lên, nhưng chia hết không thêm trang. Công thức TLB một cấp nêu rõ bỏ qua thời gian tra TLB và không fault.
- FIFO không cập nhật hàng khi hit; LRU có cập nhật; OPT nhìn tương lai. Đếm cả fault nạp đầu; LRU không được quảng cáo luôn thắng FIFO trên mọi chuỗi.
- Page fault hợp lệ có thể bình thường; cần cập nhật ánh xạ và restart lệnh, không bỏ lệnh. Thrashing không chữa máy móc bằng tăng số tiến trình khi RAM đang thiếu.
- Bài đĩa ghi đủ biên, hướng, có/không tính vòng về và thời điểm dừng. Tổng cylinder là quãng đường, chưa phải thời gian ms. SSD không có seek cơ học nhưng vẫn có độ trễ I/O.
- DMA không loại hết vai trò CPU. Blocking chặn luồng gọi, không nhất thiết chặn toàn CPU. Nonblocking không tự đồng nghĩa có thao tác asynchronous nền. Buffer, cache và spool phân biệt theo mục đích.
- Địa chỉ/offset trong tập tin là logic, không phải địa chỉ HDD trực tiếp. Số block dữ liệu không tự bao gồm block chỉ mục; dung lượng dữ liệu hữu dụng cần trừ con trỏ nếu đề có. Bitmap ở slide 76 chọn bit 1 là rảnh; không khẳng định mọi hệ thống dùng cùng quy ước.

## Tự tính và tự đối chiếu đáp số

“Độc lập” dưới đây là **hai cách tính/cài đặt khác nhau do cùng bên biên soạn thực hiện**, không phải thẩm định của người thứ hai. Không dùng nhãn đã kiểm duyệt học thuật.

### Thay trang

Chuỗi tự soạn: `1,2,3,1,4,2,5,1,2,3,4,5`; 3 frame rỗng, tính cả nạp đầu.

- FIFO: `F F F H F H F F F F F F` → **10** fault.
- LRU: `F F F H F F F F H F F F` → **10** fault.
- OPT: `F F F H F H F H H F F H` → **7** fault. Khi nhiều trang không dùng lại thì chọn số nhỏ hơn để lộ trình minh bạch; số fault tối ưu không phụ thuộc cách chọn giữa các nạn nhân hoà tối ưu.
- FIFO kiểm hàng đợi `deque` so với danh sách vào-trước-ra-trước; LRU kiểm timestamp so với danh sách độ mới. OPT tham lam nhìn tương lai được đối chiếu với đệ quy nhớ kết quả thử mọi nạn nhân khả dĩ.
- Đối chiếu thêm chuỗi slide 36: `7,0,1,2,0,3,0,4,2,3,0,3,0,3,2,1,2,0,1,7,0,1`, 3 frame rỗng: FIFO **15**, LRU **12**, OPT **9**, khớp nội dung slide 36, 38, 39. Không dùng chuỗi này làm câu hỏi tự soạn rồi gắn nhãn đề gốc.

### Quãng đường đĩa

Bộ số tự soạn: cylinder `0..99`, đầu `50`, hàng đợi `10,90,20,70`, mọi yêu cầu có sẵn; dừng khi xong yêu cầu cuối.

- FCFS: `50→10→90→20→70`, `40+80+70+50 = 240` cylinder.
- SSTF: `50→70→90→20→10`, `20+20+70+10 = 120` cylinder; không có bước hoà.
- SCAN giảm trước, tới biên 0: `50→20→10→0→70→90`, `30+10+10+70+20 = 140`; kiểm riêng bằng hai chặng `50+90 = 140`.
- C-SCAN tăng trước, tính cả lượt quay vòng: `50→70→90→99→0→10→20`, `20+20+9+99+10+10 = 168`; kiểm riêng `49+99+20 = 168`.

Bộ số slide 20: cylinder `0..199`, đầu `53`, hàng đợi `98,183,37,122,14,124,65,67`.

- FCFS tính được **640**, khớp slide 21.
- Với quy ước SCAN đi giảm tới 0, đảo chiều và dừng ở yêu cầu cuối 183: `53→37→14→0→65→67→98→122→124→183`, tổng **236**. Nếu chỉ tới 14 rồi quay thì tổng **208**, là kiểu LOOK theo định nghĩa bài học này.
- Slide 22 có dòng “208 cylinders”. Đã phát hiện cần đối chiếu hình/quy ước của bản slide thay vì dùng con số ấy làm đáp án SCAN đi tới 0. Chưa phân tích đồ hoạ của hình để khẳng định tác giả dự kiến lộ trình nào; không tự sửa nguồn hay quy kết lỗi học thuật.
- C-SCAN tăng, tới 199 rồi về 0, tính cả vòng về và dừng tại 37: tổng **382**. Đây là kết quả tự tính với quy ước cụ thể, không tuyên bố slide đã cho con số này.

### Trang, địa chỉ và Banker

- `S=72766, B=2048`: **36** trang, dùng trang cuối **1086** byte, thừa **962** byte; khớp ví dụ slide chương 9 trang chiếu 29.
- `S=10000, B=4096`: **3** trang/block dữ liệu, tổng cấp **12288**, thừa **2288** byte. Kiểm `ceil(S/B)` với `(S+B−1)//B`, và phần thừa `N*B−S` với `(-S)%B`.
- `S=8192, B=4096`: **2** trang, thừa **0**, kiểm trường hợp chia hết.
- `LA=2050, B=1024, page_table[2]=5`: `p=2, d=2`, **PA=5122**; kiểm thương/dư và ghép ngược.
- TLB một cấp, `t=10 ns, h=0.8`, bỏ qua tra TLB và không fault: `0.8*10+0.2*20 = 12 ns`, đúng giả thiết slide 35 chương 9.
- Banker ví dụ ba tiến trình: tổng 5, Allocation A/B/C = `1,1,2`, Max = `2,3,3`, Available = 1, Need = `1,2,1`. Chuỗi `C,A,B` cho Work `1→3→4→5`, safe.
- Banker câu thử cấp: tổng 3, Allocation A/B = `1,1`, Max = `3,2`, Available = 1. Ban đầu chuỗi `B,A` tồn tại. Thử cấp thêm 1 cho A cho Work = 0, Need = `1,1`: unsafe, hoãn và hoàn tác; không gọi trạng thái ban đầu là deadlock.

## Kiểm tra và tái lập không cài thêm công cụ

Đã chạy Python đọc UTF-8 để kiểm: hình dạng ContentPack; đủ trường theo types; ID duy nhất; chapterId/sectionId hợp lệ; prerequisite chỉ tới chapter/section có thật; priority nguyên trong 0..4; scope final; interaction trong union; công thức/terms/steps đầy đủ; mỗi choice có 4 ID ngữ nghĩa riêng, answer tồn tại và feedback không trùng; mỗi short ≤4 ký tự; source basename có thật trong đúng bộ Elib; locator slide không vượt số slide; nhãn authored và review không nhận đã thẩm định.

Sau biên tập vị trí phương án, phân bố vị trí đáp án đúng (đếm từ 1) là **5 / 6 / 5 / 5**. Đáp án lưu bằng ID ngữ nghĩa, không phụ thuộc vị trí, nên app vẫn có thể xáo phương án. Không tuyên bố đã kiểm browser hay đã có mô phỏng tương tác: đây là lượt nội dung.

Có thể chạy kiểm nhanh dưới đây từ thư mục môn học. Đặt `$OutputEncoding = [System.Text.UTF8Encoding]::new($false)` nếu dán mã Python có tiếng Việt vào PowerShell pipeline.

```powershell
@'
import json
from pathlib import Path
from collections import Counter

p = json.loads(Path("course-web/content/final.json").read_text(encoding="utf-8"))
assert set(p) == {"chapters", "questions"}
chapters, questions = p["chapters"], p["questions"]
chapter_ids = {c["id"] for c in chapters}
sections = {s["id"]: c["id"] for c in chapters for s in c["sections"]}
all_ids = [c["id"] for c in chapters] + list(sections) + [q["id"] for q in questions]
assert len(all_ids) == len(set(all_ids))
assert len(chapters) == 8 and len(sections) == 24 and len(questions) == 40
for c in chapters:
    assert c["number"] == int(c["id"][2:]) and c["scopes"] == ["final"]
    assert len(c["sections"]) >= 3 and c["sources"] and c["review"]
    assert all(x in chapter_ids for x in c["prerequisites"])
    for s in c["sections"]:
        assert all(s[k] for k in ("text", "analogy", "example", "formula", "terms", "steps", "pitfall", "check"))
        assert s["interaction"] in {"process", "cpu", "paging", "deadlock", "disk", "race"}
for q in questions:
    assert sections[q["sectionId"]] == q["chapterId"]
    assert q["scopes"] == ["final"] and type(q["priority"]) is int and 0 <= q["priority"] <= 4
    assert all(q[k] for k in ("prompt", "formula", "steps", "explanation", "example", "pitfall", "check", "sources", "review"))
    assert all(x in chapter_ids or x in sections for x in q["prerequisites"])
    assert all(r["kind"] == "authored" and "slide " in r["locator"] for r in q["sources"])
    if q["type"] == "short":
        assert 1 <= len(q["answer"]) <= 4
    else:
        assert q["type"] == "choice" and len(q["choices"]) == 4
        assert len({x["id"] for x in q["choices"]}) == 4
        assert q["answer"] in {x["id"] for x in q["choices"]}
        assert len({x["feedback"] for x in q["choices"]}) == 4
counts = Counter(q["chapterId"] for q in questions)
assert all(counts[c] >= 5 for c in chapter_ids)
assert sum(q["type"] == "short" for q in questions) == 19
print("PASS", len(chapters), len(sections), len(questions), counts)
'@ | python -X utf8 -
```

Để tái lập phần tính, mã sau dùng hai cách tách biệt cho thay trang và kiểm thêm đường đĩa, số trang, Banker. Không đọc hay sửa tệp nguồn.

```python
from collections import deque
from functools import lru_cache

def policy_faults(trace, size, policy):
    frames, fifo, last = [], deque(), {}
    faults = 0
    for i, page in enumerate(trace):
        if page not in frames:
            faults += 1
            if len(frames) == size:
                if policy == "FIFO":
                    victim = fifo.popleft()
                elif policy == "LRU":
                    victim = min(frames, key=lambda x: last[x])
                else:
                    victim = max(frames, key=lambda x:
                        trace.index(x, i + 1) if x in trace[i + 1:] else len(trace) + 1)
                frames.remove(victim)
            frames.append(page)
            if policy == "FIFO":
                fifo.append(page)
        last[page] = i
    return faults

def independent_faults(trace, size):
    arrival, recency = [], []
    fifo_faults = lru_faults = 0
    for page in trace:
        if page not in arrival:
            fifo_faults += 1
            if len(arrival) == size:
                arrival.pop(0)
            arrival.append(page)
        if page in recency:
            recency.remove(page)
        else:
            lru_faults += 1
            if len(recency) == size:
                recency.pop(0)
        recency.append(page)
    @lru_cache(None)
    def optimum(i, state):
        if i == len(trace):
            return 0
        page = trace[i]
        if page in state:
            return optimum(i + 1, state)
        if len(state) < size:
            return 1 + optimum(i + 1, tuple(sorted(state + (page,))))
        return 1 + min(optimum(i + 1, tuple(sorted(
            tuple(x for x in state if x != victim) + (page,)))) for victim in state)
    return fifo_faults, lru_faults, optimum(0, ())

t = [1,2,3,1,4,2,5,1,2,3,4,5]
assert tuple(policy_faults(t, 3, a) for a in ["FIFO", "LRU", "OPT"]) == independent_faults(t, 3) == (10,10,7)
slide = [7,0,1,2,0,3,0,4,2,3,0,3,0,3,2,1,2,0,1,7,0,1]
assert tuple(policy_faults(slide, 3, a) for a in ["FIFO", "LRU", "OPT"]) == (15,12,9)

def distance(path):
    return sum(abs(b-a) for a,b in zip(path, path[1:]))

assert distance([50,10,90,20,70]) == 240
assert distance([50,70,90,20,10]) == 120
assert distance([50,20,10,0,70,90]) == (50-0)+(90-0) == 140
assert distance([50,70,90,99,0,10,20]) == (99-50)+(99-0)+(20-0) == 168
assert distance([53,98,183,37,122,14,124,65,67]) == 640
assert distance([53,37,14,0,65,67,98,122,124,183]) == 236
assert distance([53,65,67,98,122,124,183,199,0,14,37]) == 382
for size, block, expected, waste in [(72766,2048,36,962),(10000,4096,3,2288),(8192,4096,2,0)]:
    q, r = divmod(size, block)
    pages = q + bool(r)
    assert pages == (size+block-1)//block == expected
    assert pages*block-size == (-size)%block == waste
assert divmod(2050,1024) == (2,2) and 5*1024+2 == 5122

def safe_sequence(available, allocation, maximum):
    work, done, sequence = available, set(), []
    while True:
        candidate = next((i for i in range(len(allocation)) if i not in done and maximum[i]-allocation[i] <= work), None)
        if candidate is None:
            return sequence if len(done) == len(allocation) else None
        work += allocation[candidate]
        done.add(candidate)
        sequence.append(candidate)

assert safe_sequence(1,[1,1,2],[2,3,3]) is not None
assert safe_sequence(1,[1,1],[3,2]) == [1,0]
assert safe_sequence(0,[2,1],[3,2]) is None
print("PASS: replacement, disk distance, pages, translation, Banker")
```

## Chưa bao phủ và bàn giao

- Ưu tiên hiểu nền tảng: chưa thay thế toàn bộ 62/46/44/68/87/48/52/121 slide bằng bài học tương ứng. Chương 6 chưa đi sâu chứng minh Peterson, memory barrier, monitor và priority inheritance; chương 7 chưa bao phủ API POSIX/Java; chương 8 chưa có bài nhiều vector tài nguyên hoặc thuật toán phát hiện chi tiết; chương 9 chưa dạy bảng trang nhiều cấp và kiến trúc CPU; chương 10 chưa đi sâu cấp frame, clock/second-chance, COW hay cấp phát kernel.
- Chương 11–13 **đã có nội dung căn bản**, không để chapter rỗng; nhưng chưa bao phủ RAID, SAN/NAS, phát hiện/sửa lỗi lưu trữ, STREAMS, quản lý điện năng, hiệu năng I/O nâng cao, NFS/VFS, phục hồi và mọi phần triển khai hệ thống tập tin trong file gộp.
- Cần người có trách nhiệm môn học xác nhận ranh giới thi, thuật ngữ/giả thiết địa phương và vấn đề SCAN/LOOK trên slide 22. Không tự coi các mức priority hoặc số câu 5/chương là cấu trúc đề thi.
- Chưa thẩm định độc lập; chưa chạy app, browser, backend hoặc bài thi trên máy; chưa tuyên bố mọi interaction đã hoạt động. Session tích hợp có thể dùng ghi chú này để cập nhật `docs/handoff.md`; tác vụ con chỉ được phép tạo hai tệp nên không ghi đè handoff của người khác.

## English summary

Authored study content based on the local Elib `041701_998` PPTX set: 8 chapters (6–13), 24 lesson sections, 40 questions, including 19 short answers of at most four characters. Chapter numbers/titles follow the actual lecture decks. References use exact presentation slide positions; the chapter 13 deck's embedded textbook chapters 14/15 are explicitly distinguished. Final-exam scope is provisional and unconfirmed. Content and numerical checks are self-reviewed, **not independently academically validated**. No original exam questions, student reports, source files, application code, or backend code were copied or changed.

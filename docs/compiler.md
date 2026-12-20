# Chạy mã qua sandbox / Remote sandbox runner

## Không giả lập kết quả

GitHub Pages chỉ phục vụ tệp tĩnh; trình duyệt không trực tiếp biên dịch/chạy Java, C hoặc C++ bằng Firebase hay một shell của ứng dụng. Adapter `src/compiler.ts` **không** có shell, `eval`, runtime giả hoặc kết quả dựng sẵn. Python cũng theo cùng adapter sandbox, không tải runtime/weights khác. Nếu thiếu endpoint, `runCode` báo lỗi rõ ràng; UI vẫn cho xem/sao chép ví dụ.

```ts
runCode(
  language: 'python' | 'c' | 'cpp' | 'java',
  code: string,
  stdin: string,
  signal: AbortSignal,
): Promise<{ stdout: string; stderr: string; status: string }>
```

Caller tạo AbortController, cho nút hủy gọi `abort()`, disable chạy lặp ngoài ý muốn, và render stdout/stderr/status bằng **textContent**, không HTML. Đổi trang nên hủy request. Hủy ở browser không bảo đảm job máy chủ đã dừng: sandbox bắt buộc có deadline/hủy tài nguyên riêng.

## Cấu hình và hợp đồng endpoint

```dotenv
VITE_COMPILER_ENDPOINT=https://<your-approved-sandbox-host>/run
# Default is firebase; only explicit 'none' enables unauthenticated loopback development.
VITE_COMPILER_AUTH_MODE=firebase
```

URL được nhúng public, phải HTTPS (HTTP chỉ cho localhost/127.0.0.1/[::1]), không credentials, query hoặc fragment; redirect bị chặn. **Chỉ trỏ tới máy chủ tin cậy do quản trị viên kiểm soát**: adapter sẽ gửi Firebase ID token cho endpoint đã cấu hình; không nhận endpoint từ input người dùng hoặc query URL. Không nhúng shared API secret trong `VITE_*`.

POST JSON, `Content-Type: application/json`, `Accept: application/json`, mặc định `Authorization: Bearer <Firebase ID token>` cho user đã đăng nhập project nmhdhtdtu:

```json
{ "language": "python", "code": "print(input())", "stdin": "hello\n" }
```

HTTP 2xx với `Content-Type: application/json` và ba chuỗi:

```json
{ "stdout": "hello\n", "stderr": "", "status": "success" }
```

Status là chuỗi ngắn do sandbox trả (khuyến nghị `success`, `compile_error`, `runtime_error`, `time_limit`, `memory_limit`, `output_limit`); adapter không bịa kết quả từ source. Lỗi HTTP/mạng/JSON là rejected Promise, không phải output của chương trình. Không trả stack trace nội bộ/token/path máy chủ trong stderr.

Giới hạn adapter: code không rỗng **≤64.000 byte UTF-8**, stdin **≤16.000 byte**, response body tổng **≤128.000 byte**, status ≤120 ký tự. Timeout **15 giây** bao gồm lấy ID token, fetch và đọc response. Giới hạn response kiểm tra khi đọc streaming, không tin `Content-Length`. `credentials:'omit'`, `cache:'no-store'`, `referrerPolicy:'no-referrer'`. Server phải áp dụng giới hạn của chính nó; client có thể bị sửa. `VITE_COMPILER_AUTH_MODE=none` chỉ được chấp nhận với loopback để test local, không cho remote public.

Endpoint không dùng Firebase callable wire protocol: đây là REST JSON riêng, cần server xác minh Firebase Admin `verifyIdToken` đúng issuer/audience/project và quyền/quota trước khi enqueue job. Không truyền ID token vào tiến trình/container chạy bài. Nếu cần App Check cho compiler, bổ sung token riêng và xác thực phía endpoint; adapter hiện tại **không gửi App Check cho compiler**, không tuyên bố có protection đó. Callable feedback/events Firebase là đường đi khác và có App Check.

## Điều kiện sandbox bắt buộc trước production

- **Tách biệt thực thi**: dùng dịch vụ sandbox được quản trị hoặc worker cô lập chuyên dụng (ví dụ microVM/gVisor theo threat model), không `exec` mã người dùng trong host Functions/server API. Container thường không tự đủ làm ranh giới bảo mật mạnh cho mã thù địch. Không chạy compiler này trong Cloud Functions hiện có.
- **Giới hạn cứng phía server**: CPU time, wall time (đề xuất ≤5 giây runtime và tổng compile+run <12 giây), RAM (ví dụ 128–256 MiB), process/thread count, file count, disk, FD, output bytes; kill toàn process tree/cgroup khi hết hạn. Chọn giới hạn thực tế theo Java/compiler overhead, không chỉ đo source. Có timeout enqueue và tải hệ thống, không để hàng đợi vô hạn.
- **Không quyền đặc biệt**: non-root, read-only root filesystem, thư mục tạm riêng cho từng job và xóa an toàn, không host mount/socket, không cloud credentials/metadata, không secrets/env của server; default-deny network cả ingress/egress/DNS, chặn cloud metadata. Drop capabilities; seccomp/AppArmor/SELinux phù hợp. Chống fork bomb và thoát sandbox; patch runtime/kernel/toolchain định kỳ.
- **Toolchain cố định**: allowlist đúng bốn ngôn ngữ và version; không cho user truyền compiler flags, filesystem path, command, URL dependency hoặc shell interpolation. Tạo file cố định trong job riêng, gọi executable/argv cố định trong sandbox. Java xác định hợp đồng lớp `Main` ở UI; không tự tải Maven/package ngoài mạng. Không coi bộ lọc keyword là sandbox.
- **Auth/abuse**: xác minh token trước khi chạy; quota theo UID và toàn dịch vụ, concurrency nhỏ, input size từ lúc nhận body, App Check hoặc giải pháp chống bot có đánh giá riêng, budget/billing alerts. Không cho CORS thay thế Auth. Chặn request chưa xác thực trước khi tiêu tốn tài nguyên compile.
- **CORS**: allowlist origin GitHub Pages thực tế, ví dụ `https://<account>.github.io` (origin không có subpath), localhost chỉ ở dev. OPTIONS cho POST/Content-Type/Authorization; không wildcard tùy tiện, không cookies. Chấp nhận GitHub Pages subpath vì endpoint là absolute URL. Giới hạn request/response kể cả gzip/decompression.
- **Quyền riêng tư**: code/stdin gửi tới dịch vụ phải được UI giải thích trước khi chạy. Không lưu/log source, stdin, stdout, token, IP/raw UA hoặc thông tin cá nhân vào analytics; xử lý trong bộ nhớ/tmp job với retention ngắn nhất và xóa sau chạy. Đánh giá log reverse proxy/cloud vì log hạ tầng có thể chứa IP; vận hành phải giảm/redact, giới hạn truy cập/retention và thông báo phù hợp.
- **Vận hành**: pentest sandbox riêng, test tải, monitor tổng hợp không nội dung, circuit breaker và kill switch. Backend này **chưa cung cấp/chưa deploy runtime sandbox**; endpoint chỉ là adapter contract. Không bật nút “sẵn sàng chạy” chỉ vì có chuỗi URL.

## Kiểm tra thủ công trước phát hành

Với harness/local endpoint tin cậy, kiểm: chưa cấu hình báo lỗi thật; source/input quá giới hạn bị chặn trước fetch; token hợp lệ/thiếu token; preflight origin; bốn toolchain chạy mẫu; compile/runtime error giữ stderr; cancel/timeout; response quá lớn/malformed/non-JSON/HTTP error/redirect; source không bị log; job vô hạn/fork/disk/network bị sandbox chặn. Chưa có endpoint thật nên chưa kiểm thử thực thi hay tuyên bố bốn runtime hoạt động. Không chạy mã thù địch trên máy ứng dụng để thử adapter.

## English summary

`runCode` only POSTs to an explicitly configured trusted remote sandbox. There is no local shell execution, fabricated output, or bundled language runtime. Missing configuration is an honest error. Default authentication uses a Firebase ID token; unauthenticated mode is loopback-only. Contract: `{language,code,stdin}` → JSON `{stdout,stderr,status}`. Client limits: 64 KB source, 16 KB stdin, 128 KB response, 15-second abortable wait. The sandbox must independently enforce authentication, quotas, CORS, strict CPU/memory/process/disk/network limits, non-root per-job isolation, bounded output and secure cleanup. GitHub Pages cannot execute C/C++/Java directly. The sandbox is not implemented/deployed by this integration, and its security/runtime behavior remains unverified.

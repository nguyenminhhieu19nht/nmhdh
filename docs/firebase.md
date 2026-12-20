# Firebase: cấu hình thật, quyền tối thiểu / Real configuration, least privilege

## Trạng thái hiện tại

Project đích: **nmhdhtdtu**. Chưa có web config trong mã nguồn, chưa triển khai hay xác minh kết nối production. Khi thiếu API key/auth domain/app ID, ứng dụng phải giữ lưu cục bộ; `cloudStatus()` không báo đã kết nối chỉ vì có project ID. Không có service-account key hoặc admin token trong frontend.

### Thiết lập do người quản trị thực hiện

1. Đăng ký Web App trong Firebase Console của đúng project. Bật Google provider trong Authentication; thêm domain GitHub Pages và domain phát triển vào Authorized domains. Popup cần được gọi từ thao tác người dùng; nếu trình duyệt chặn, UI hiển thị lỗi, không giả đăng nhập.
2. Tạo Firestore; chọn vị trí phù hợp trước khi tạo (không tự di chuyển database). Functions sử dụng `asia-southeast1`. Cài dependency frontend `firebase` tại root, dependency Functions trong thư mục `functions` bằng package manager dự án; không cần cài công cụ global.
3. Cung cấp các biến build Vite dưới đây. Đây là cấu hình public được nhúng vào JS, **không phải bí mật**; security nằm ở Auth, App Check, rules và server validation. Không đặt private key, token dài hạn hoặc service-account JSON vào `VITE_*`.
4. Đăng ký App Check cho Web App với reCAPTCHA v3/site key và domain được phép. Bật enforcement cho Firestore trong Console sau khi kiểm tra token. Callable Functions đã bắt buộc App Check trong production bằng `enforceAppCheck`; chỉ Functions Emulator bỏ yêu cầu này. Đọc thông báo quyền riêng tư của reCAPTCHA và cho người dùng biết dịch vụ chống lạm dụng này; app không cài Google Analytics.
5. Sau khi duyệt rules/tests và chi phí Node 22/Functions/Firestore (có thể cần Blaze), quản trị viên mới tự triển khai rules, indexes và hai functions bằng Firebase CLI dự án. Tệp `firebase.json` không chứa Hosting vì frontend chạy GitHub Pages. Agent không triển khai.

```dotenv
VITE_FIREBASE_API_KEY=<public web api key>
VITE_FIREBASE_AUTH_DOMAIN=<authorized firebase auth domain>
VITE_FIREBASE_PROJECT_ID=nmhdhtdtu
VITE_FIREBASE_APP_ID=<firebase web app id>
VITE_FIREBASE_APP_CHECK_SITE_KEY=<public recaptcha v3 site key>
```

Không có config giả hay tự fallback project khác. Không có cờ frontend tắt App Check production. Firebase emulator ports đã khai báo trong `firebase.json`, nhưng frontend **không tự nối emulator**; nếu làm test tích hợp phải dùng harness riêng hoặc nối SDK emulator có chủ đích. Không gửi dữ liệu test vào project thật.

## API cho UI

Tất cả export nằm trong `src/cloud.ts`. Firebase SDK chỉ được import động khi cần tính năng cloud; `cloudStatus()` và `setAnalyticsConsent()` không tải SDK.

```ts
cloudStatus(): string
signIn(): Promise<void>                         // Google popup
signOutUser(): Promise<void>
subscribeAuth(callback: (user: {
  uid: string; displayName: string; admin: boolean
} | null) => void): () => void
saveProgress(state: StudyState): Promise<void>
loadProgress(): Promise<StudyState | null>
sendFeedback(data: {
  category: string; message: string; questionId?: string
}): Promise<string>                             // document id
setAnalyticsConsent(consent: boolean): void
sendEvent(data: {
  type: string; target: string; ownerDevice: boolean
}): Promise<void>
getAdminData(): Promise<{ feedback: unknown[]; events: unknown[] }>
getCompilerIdToken(): Promise<string>           // internal adapter helper
```

UI phải `await`/`catch` thao tác ghi, hiển thị lỗi mạng/quota/quyền và giữ bản local khi lỗi. `subscribeAuth` phát `null` nếu chưa cấu hình/lỗi khởi tạo; nó không thay thế thông báo lỗi từ thao tác. Nút admin dựa vào custom claim chỉ để trình bày; rules mới quyết định quyền thật. Claims được làm mới qua `onIdTokenChanged`; sau cấp/thu hồi quyền, người dùng đăng nhập lại để nhận token mới. Thu hồi tài khoản/token ở Auth khi cần ngăn truy cập khẩn cấp.

## Dữ liệu và giới hạn

- **Progress**: `/progress/{uid}` chỉ tài khoản đó được get/delete/create/update; không list. Ba trường duy nhất: `schemaVersion:1`, `payload` (JSON string StudyState), `updatedAt` (server timestamp). SDK kiểm tra cấu trúc và tối đa **180.000 byte UTF-8**; rules giới hạn string 180.000 và không parse JSON. Payload không index. Mỗi tài khoản có một snapshot, ghi sau thắng; không tự merge hoặc đồng bộ nền. UI phải xin phép trước khi tải cloud đè local, không gọi ghi theo từng phím.
- Validator tiến độ: completed/bookmarks ≤1.000 ID; notes ≤500 mục, mỗi nội dung ≤8.000 ký tự; history ≤200 lần; mỗi lần/session ≤500 câu/answer; mỗi choice order ≤100 ID; title ≤300 ký tự; contentVersion ≤100; fontSize 10–40. Tổng vẫn phải dưới 180 KB. Giới hạn này có thể khiến tiến độ lớn chưa đồng bộ được: giữ local và cho xuất backup, không cắt thầm lặng.
- **Góp ý**: callable `submitFeedback` nhận category `content|bug|suggestion|other`, message sau trim **10–2.000 ký tự** và ≤8.000 byte; optional questionId tối đa 100, mẫu `[A-Za-z0-9][A-Za-z0-9_.:-]*`. Từ chối trường dư. **5 góp ý/giờ/tài khoản**.
- **Sự kiện**: callable `recordEvent` chỉ nhận type `page_view|lesson_open|lesson_complete|practice_start|practice_complete|exam_start|exam_complete|bookmark`; target là ID nội dung cùng mẫu trên (không URL); ownerDevice boolean; **consent phải bằng true**. **120 sự kiện/giờ/tài khoản**. ownerDevice chỉ là nhãn tự khai, không phải bằng chứng quản trị hay fingerprint.
- Rate limit là fixed window một giờ kể từ yêu cầu đầu tiên, kiểm/ghi **cùng transaction** với document đích; request bị từ chối không ghi sự kiện. Collection `_rateLimits` bị cấm mọi client; doc có UID để giới hạn theo Auth, count/time và TTL xóa sau khoảng 24 giờ. TTL xóa không tức thì và không ảnh hưởng tính đúng của giới hạn. Không có giới hạn toàn project ngoài `maxInstances:10`; cần quota/budget alert và chống tạo tài khoản hàng loạt trước phát hành công khai.
- feedback/events chỉ lưu các trường đã kiểm tra và `createdAt`; không gắn UID/email/displayName/IP/raw UA/code/token. **Free text không thể bảo đảm tự động loại mọi PII**: backend chặn mẫu email/điện thoại/IPv4/URL thông dụng, UI phải cảnh báo không nhập họ tên, mã sinh viên, thông tin cá nhân hay mã nguồn, có quy trình kiểm duyệt/xóa. Không mô tả bộ lọc này là bộ DLP hoàn chỉnh.
- Tiến độ/ghi chú là dữ liệu riêng của người dùng, không công khai/Git. Người dùng vẫn có thể tự nhập thông tin cá nhân vào ghi chú: UI cần hướng dẫn không làm vậy. Auth của Firebase tự quản lý danh tính Google; cam kết không lưu PII ở đây áp dụng collection thống kê/góp ý và log ứng dụng, không phủ nhận Auth có UID/email hay log hạ tầng do Firebase/Google quản lý.
- Admin có thể đọc feedback/events qua rules; client không được ghi/sửa/xóa kể cả admin. `getAdminData` xác minh claim rồi query tối đa **100 bản ghi mới nhất mỗi collection**, không download toàn bộ. `createdAt` dùng single-field index mặc định, không cần composite index.

## Consent analytics: bắt buộc hai lớp

Mặc định consent trong adapter là **false**. Khi UI hiển thị lựa chọn thống kê riêng biệt và người dùng đồng ý, gọi `setAnalyticsConsent(true)`; khi rút lại gọi `false` ngay. `sendEvent` khi tắt là no-op (không tải SDK/không request); khi bật mới gửi đúng `{...,consent:true}`. Callable xác thực Auth + App Check + kiểm `consent === true`, không nhận sự kiện thiếu consent. Không tự gửi `page_view` khi import hoặc đăng nhập; sign out tắt consent. `loadProgress()` không tự coi `settings.analytics` tải từ cloud là consent mới. UI cần đồng bộ lựa chọn hiện hành rõ ràng và không gọi setter true trước khi có sự đồng ý hợp lệ.

Consent của client là tuyên bố cho từng request, không phải hồ sơ pháp lý hay cơ chế xác minh ý chí chống client độc hại. Nếu cần audit/revocation có hiệu lực với client đã sửa mã, bổ sung consent registry riêng do server kiểm trong cùng transaction; phiên bản này không tuyên bố có chức năng đó. Không thu thập fingerprint, không tracking ẩn. Người học không đồng ý vẫn dùng bài học/luyện tập bình thường.

## Quản trị / vận hành

- Cấp custom claim `{admin:true}` bằng Admin SDK trong môi trường tin cậy của quản trị viên sau khi kiểm đúng UID. Không có endpoint tự cấp quyền, danh sách email admin frontend hoặc hướng dẫn nhúng key. Không ghi đè các custom claims khác khi cập nhật. Bảo vệ IAM tài khoản deploy.
- Bật retention thực tế: chỉ giữ góp ý/sự kiện trong thời hạn đã công bố (đề xuất tối đa 90 ngày), chạy tác vụ xóa quản trị định kỳ hoặc thêm TTL `expiresAt` sau khi duyệt chính sách. **Chưa có job tự xóa feedback/events trong bản này**. Trước production phải hoàn thành chính sách retention, xóa dữ liệu/tài khoản theo yêu cầu, hạn chế người đọc admin, budget alerts, CORS/Auth domain và kiểm tra App Check.
- Không log request body, token hoặc dữ liệu progress. Source Functions không log. Log truy cập/hạ tầng của nhà cung cấp có thể có metadata mạng; quản trị viên phải rà soát quyền, retention và thông báo riêng tư tương ứng.

## Kiểm thử và phần chưa xác minh

Đã cung cấp pure validators không phụ thuộc Firebase. Chạy từ `functions`:

```sh
node --test test/validators.test.js
npm run check
```

Trên PowerShell bị chặn npm.ps1, dùng `npm.cmd test` và `npm.cmd run check`. Bộ `adapters.test.js` cần TypeScript devDependency từ root; test này thay env build/fetch để kiểm tra adapter thật mà không gọi Firebase/sandbox. Kết quả integration hiện tại: **6/6 node:test pass**, Functions syntax check pass, typecheck riêng `src/cloud.ts src/compiler.ts` pass. Typecheck toàn root ở thời điểm kiểm tra bị chặn bởi engine/storage đang được triển khai song song; parent cần chạy lại sau khi ghép.

Test bao gồm payload hợp lệ/sai, trường dư, PII phổ biến, consent, target và biên quota. Chưa chạy emulator/rules integration hay production. Trước deploy cần emulator tests: unauth denied; user A không đọc/ghi progress B; list progress denied; payload vượt giới hạn/trường dư denied; feedback/events client writes denied; read admin claim allowed/nonadmin denied; arbitrary collections denied; callable thiếu Auth/App Check/schema/consent denied và requests đồng thời không vượt quota. Không chạy test integration với dữ liệu người học thật.

## English summary

This integration is **not deployed or connected yet**. Supply real public Firebase web config plus an App Check reCAPTCHA v3 site key. Lazy SDK imports, Google popup authentication, self-only 180 KB progress snapshots, custom-claim-only admin reads, and Node 22 callable Functions are implemented. Production callables enforce Auth and App Check, strict schemas, explicit `consent:true` for optional analytics, and transactional per-user limits (feedback 5/hour, events 120/hour). The UI must explicitly call `setAnalyticsConsent(true)` only after an informed opt-in and false on withdrawal; default is off. Events contain content IDs, not URLs or identities. No raw IP/UA/code is stored by application handlers. Free-text PII filtering is heuristic, not a guarantee. Firebase Auth/infrastructure have their own identity/metadata handling. Admin queries return at most 100 latest rows per collection. Cloud progress is last-write-wins, not automatic conflict merging. Validator unit tests are available; rules/emulator/production enforcement and retention/deletion operations still require operator verification before release.

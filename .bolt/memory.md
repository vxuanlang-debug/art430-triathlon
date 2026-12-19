# Project memory

## Product intent & audience

- **ART 4.30 Running Club** — ứng dụng dashboard (Vite + React) cho thành viên/quản trị CLB chạy bộ.
- Dashboard "Tổng quan" gồm: cột mốc toàn CLB (tổng km Run/Bike/Swim), đếm ngược giải tiếp theo, bài tập hôm nay, tuần lượng tuần, bảng vàng Grand Prix, biểu đồ xu hướng volume tháng, Hero banner động, thư viện ảnh CLB.
- UI tiếng Việt, đối tượng là CLB chạy bộ Việt Nam.
- Bộ test (57 test, đều pass) và build thành công.

## Brand personality & voice

- Năng động, thể thao, gắn kết cộng đồng; copy tiếng Việt.

## Visual design & UX direction

- **Bảng màu chủ đạo:** nền tối, điểm nhấn xanh neon `#a3e635` (Chạy), cam `#fb923c` (Đạp), xanh dương `#38bdf8` (Bơi), vàng cho Grand Prix — glow viền card theo màu từng môn khi hover.
- **Hero banner:** cao ~280px mobile / ~380px desktop, rounded-2xl, phủ gradient tối, auto-carousel 5s (pause on hover), cross-fade + Ken Burns zoom, nút mũi tên + dots; 3 slide mẫu (chạy/đạp/bơi).
- **Micro-animations:** Count-up ~1.2s cho số liệu lớn (khi mở trang hoặc đổi năm); card xuất hiện fade-in-up lần lượt.
- **Gallery:** lưới ảnh responsive, lọc theo Giải đấu / Buổi tập / Khoảnh khắc, lightbox toàn màn hình (đóng bằng X hoặc Esc), đặt dưới bảng vàng.

## Decisions, constraints & rationale

- **Preview crash đã được khắc phục** (lỗi "This page didn't load"): hai nguyên nhân — (1) client Supabase phía trình duyệt ném lỗi khi biến môi trường chưa được nạp kịp vào dev server, (2) app chặn render trang chủ cho đến khi đăng nhập (redirect về /auth). Đã sửa:
  - Khởi tạo Supabase client **chịu lỗi**: nếu thiếu biến môi trường, app chạy ở chế độ không đăng nhập thay vì crash.
  - Trang chủ hiển thị thẳng cho mọi người, không còn chặn đăng nhập hay redirect; các trang khác (hồ sơ, xếp hạng, quản trị) vẫn yêu cầu đăng nhập.
- Auth trang chủ **tắt để xem trước UI**; khôi phục khi người dùng yêu cầu.
- Dữ liệu ảnh/banner lưu trong bảng DB riêng; quyền thêm/sửa/xóa ảnh chỉ dành cho tài khoản **Admin**. Không lưu credential nào trong memory.
- CSDL hosted từng bị trống → đã tạo lại bảng tài khoản và bảng ảnh; DB ảnh hiện có 3 ảnh mẫu.
- `npm install` cần `--legacy-peer-deps` (peer dependencies); cân nhắc pnpm.
- Ảnh tải lên được nhúng trực tiếp; cũng hỗ trợ dán URL ảnh.
- Trang Quản trị có 2 tab: "Thành viên" và "Banner & Ảnh" (kéo-thả/chọn ảnh, tiêu đề, mô tả, danh mục, thứ tự, tick "Hiển thị trên Banner trang chủ", nút Sửa/Xóa).
- Dev server có thể cần khởi động lại sau khi thêm/sửa biến môi trường `.env` (Vite nạp env lúc start).

## Open questions & assumptions

- Khi nào/khôi phục login check cho trang chủ (chờ yêu cầu).
- Dữ liệu dashboard (cột mốc, bảng vàng) là mock hay từ backend thật — chưa xác nhận; ảnh/banner đã nối DB thật.
- Nên thêm fallback mock data an toàn cho dashboard/ảnh khi DB trống để tránh crash render? (chưa làm, chỉ khắc phục lỗi env).
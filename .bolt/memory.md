# Project memory

## Product intent & audience

- **ART 4.30 Running Club** — dashboard app (Vite + React) cho thành viên/quản trị CLB chạy bộ Việt Nam; UI tiếng Việt.
- Trang chủ "Tổng quan": cột mốc toàn CLB (tổng km Run/Bike/Swim), đếm ngược giải tiếp theo, bài tập hôm nay, tuần lượng, bảng vàng Grand Prix, biểu đồ volume 12 tháng, Hero banner động, thư viện ảnh.
- Nguồn dữ liệu: Google Sheet CLB + DB ảnh (Supabase). Bolt Preview chặn các API này → server trả HTML thay vì JSON.
- 57 test pass, build thành công.

## Brand personality & voice

- Năng động, thể thao, gắn kết cộng đồng; copy tiếng Việt.

## Visual design & UX direction

- **Bảng màu:** nền tối; điểm nhấn xanh neon `#a3e635` (Chạy), cam `#fb923c` (Đạp), xanh dương `#38bdf8` (Bơi), vàng cho Grand Prix; glow viền card theo màu môn khi hover.
- **Hero banner:** ~280px mobile / ~380px desktop, rounded-2xl, gradient tối, auto-carousel 5s (pause on hover), cross-fade + Ken Burns, mũi tên + dots. Ảnh banner click mở lightbox toàn màn hình.
- **Micro-animations:** Count-up ~1.2s cho số liệu lớn; card fade-in-up lần lượt.
- **Gallery:** lưới responsive, lọc Giải đấu / Buổi tập / Khoảnh khắc, lightbox toàn màn hình (X hoặc Esc), đặt dưới bảng vàng.

## Decisions, constraints & rationale

- **Điều hướng:** menu luôn hiển thị ở mọi trang (kể cả chưa đăng nhập), trang chủ mở tự do. Nút **Quản trị** góc phải trên cùng, chỉ hiện khi đăng nhập bằng tài khoản Admin.
- **Trang chủ đã bật lại fetch dữ liệu thật** (theo yêu cầu người dùng): loader gọi Google Sheet (VĐV, giải, lịch tập, biểu đồ tháng) và DB ảnh cho banner/gallery; nếu nguồn không kết nối được (Preview chặn) → tự fallback về mock data, không trắng trang. Khi sửa mock data: tránh để sót đoạn mảng trùng lặp (từng xảy ra với `bannerSlides`).
- **Mock data chuẩn CLB** (chỉ dùng làm fallback): tổng 23.986,1 km (Run 22.698 / Ride 1.104,1 / Swim 184), 14 giải, 2.905 buổi tập, giải tiếp theo **Can Tho Heritage Marathon 2026** (27/12/2026); 8 VĐV tên minh họa, lịch tập 7 ngày, gallery mẫu đủ 3 danh mục.
- **Auth (Supabase):** trang `/auth` dùng Google OAuth (không hoạt động trong Preview) + đăng ký email/mật khẩu với bắt buộc xác nhận email; profile mới ở trạng thái chờ duyệt. Supabase client khởi tạo chịu lỗi (thiếu env → chế độ không đăng nhập). Đã có sẵn một tài khoản admin được kích hoạt, duyệt, gắn quyền Admin — **không lưu credential nào trong memory**. Preview có thể chặn đăng nhập → hướng dẫn mở tab trình duyệt riêng.
- Quyền thêm/sửa/xóa ảnh chỉ dành cho **Admin**; quản lý ảnh qua tab "Banner & Ảnh" (hiện có 3 ảnh mẫu trong DB).
- `npm install` cần `--legacy-peer-deps`; cân nhắc pnpm. Vite nạp env lúc start → khởi động lại dev server khi đổi `.env`. Dev server không tự restart từ phía assistant — hướng dẫn người dùng tải lại Preview.
- Cảnh báo nhỏ từ thư viện biểu đồ (thiếu key trong chú giải) — vô hại, chưa sửa.

## Open questions & assumptions

- Người dùng cần xác minh tên VĐV thật hiển thị đúng khi mở ngoài Preview; trong Preview vẫn có thể thấy mock do bị chặn kết nối.
- Google OAuth cần cấu hình/URL hợp lệ để chạy ngoài Preview — chưa xác nhận người dùng có muốn bỏ hẳn hay giữ song song với email/mật khẩu.
- Khi dữ liệu thật hoạt động ổn định, cần đối chiếu hình dạng dữ liệu Google Sheet/DB với mock (kể cả slide banner); cân nhắc thêm chỉ báo "đang dùng dữ liệu mẫu" cho người dùng cuối khi fallback kích hoạt (chưa có).
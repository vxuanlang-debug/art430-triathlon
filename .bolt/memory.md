# Project memory

## Product intent & audience

- **ART 4.30 Running Club** — dashboard app (Vite + React) cho thành viên/quản trị CLB chạy bộ Việt Nam; UI tiếng Việt.
- Trang chủ "Tổng quan": cột mốc toàn CLB (tổng km Run/Bike/Swim), đếm ngược giải tiếp theo, bài tập hôm nay, tuần lượng, bảng vàng Grand Prix, biểu đồ volume 12 tháng, Hero banner động, thư viện ảnh.
- Nguồn dữ liệu dự kiến: Google Sheet CLB + DB ảnh (Supabase). Bolt Preview chặn các API này → server trả HTML thay vì JSON.
- 57 test pass, build thành công.

## Brand personality & voice

- Năng động, thể thao, gắn kết cộng đồng; copy tiếng Việt.

## Visual design & UX direction

- **Bảng màu:** nền tối; điểm nhấn xanh neon `#a3e635` (Chạy), cam `#fb923c` (Đạp), xanh dương `#38bdf8` (Bơi), vàng cho Grand Prix; glow viền card theo màu môn khi hover.
- **Hero banner:** ~280px mobile / ~380px desktop, rounded-2xl, gradient tối, auto-carousel 5s (pause on hover), cross-fade + Ken Burns, mũi tên + dots. Ảnh banner click mở lightbox toàn màn hình.
- **Mock banner:** 3 slide Unsplash (chạy bộ, đạp xe, bơi lội) trong mock data với tiêu đề, mô tả, tick hiển thị banner — slide chạy ngay khi mở trang chủ. Bolt Preview có thể chặn ảnh ngoài; mở trong trình duyệt thật để xem.
- **Micro-animations:** Count-up ~1.2s cho số liệu lớn; card fade-in-up lần lượt.
- **Gallery:** lưới responsive, lọc Giải đấu / Buổi tập / Khoảnh khắc, lightbox toàn màn hình (X hoặc Esc), đặt dưới bảng vàng.

## Decisions, constraints & rationale

- **Trang chủ bỏ hoàn toàn fetch** (theo yêu cầu người dùng sau nhiều lần lỗi HTML thay JSON tại `src/routes/index.tsx`): hardcode mock data, không gọi API. Thiếu dữ liệu chỉ hiện dòng ngắn "Không tải được dữ liệu thực tế. Đang hiển thị dữ liệu mẫu."
- **Mock data chuẩn CLB:** tổng 23.986,1 km (Run 22.698 / Ride 1.104,1 / Swim 184), 14 giải, 2.905 buổi tập, giải tiếp theo **Can Tho Heritage Marathon 2026** (27/12/2026); 8 VĐV, lịch tập 7 ngày, biểu đồ 12 tháng; gallery mẫu đủ 3 danh mục.
- Người dùng không muốn chỉnh backend/API cho trang chủ — không tự khôi phục fetch mà không hỏi.
- **Auth (Supabase):** trang `/auth` dùng Google OAuth (không hoạt động trong Preview) + đăng ký email/mật khẩu với bắt buộc xác nhận email; profile mới ở trạng thái chờ duyệt. Supabase client khởi tạo chịu lỗi (thiếu env → chế độ không đăng nhập).
- Đã phát hiện DB `auth.users` trống hoàn toàn — nguyên nhân đăng nhập admin báo sai; đã tạo sẵn một tài khoản admin (email `admin@art430.club`), đã kích hoạt, đã duyệt, gắn quyền Admin. **Không lưu mật khẩu/credential nào trong memory.** Preview có thể chặn kết nối đăng nhập → hướng dẫn mở tab trình duyệt riêng.
- Quyền thêm/sửa/xóa ảnh chỉ dành cho **Admin**.
- `npm install` cần `--legacy-peer-deps`; cân nhắc pnpm. Vite nạp env lúc start → khởi động lại dev server khi đổi `.env`. Dev server không tự restart từ phía assistant — hướng dẫn người dùng tải lại Preview.
- Trang Quản trị: 2 tab "Thành viên" và "Banner & Ảnh" (kéo-thả/chọn ảnh, tiêu đề, mô tả, danh mục, thứ tự, tick hiển thị banner, Sửa/Xóa). Khi sửa mock data: tránh để sót đoạn mảng trùng lặp (đã từng xảy ra với `bannerSlides`).

## Open questions & assumptions

- Khi nào khôi phục login check cho trang chủ và fetch API thật (chờ yêu cầu người dùng — hiện hardcode theo yêu cầu).
- Google OAuth cần cấu hình/URL hợp lệ để chạy ngoài Preview — chưa xác nhận người dùng có muốn bỏ hẳn hay giữ song song với email/mật khẩu.
- Khi chuyển môi trường thật (Google Sheet + DB khả dụng), cần đối chiếu hình dạng dữ liệu thật với mock (bao gồm slide banner); cân nhắc thêm chỉ báo "đang dùng dữ liệu mẫu" cho người dùng cuối (chưa có).
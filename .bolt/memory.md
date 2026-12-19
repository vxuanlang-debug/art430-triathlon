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
- **Micro-animations:** Count-up ~1.2s cho số liệu lớn; card fade-in-up lần lượt.
- **Gallery:** lưới responsive, lọc Giải đấu / Buổi tập / Khoảnh khắc, lightbox toàn màn hình (X hoặc Esc), đặt dưới bảng vàng.

## Decisions, constraints & rationale

- **Điều hướng:** trước đây menu trên/dưới chỉ hiện khi đã đăng nhập → đã sửa để menu luôn hiển thị ở mọi trang (kể cả chưa đăng nhập), giữ trang chủ mở tự do. Nút **Quản trị** ở góc phải trên cùng, chỉ hiện khi đăng nhập bằng tài khoản Admin.
- **Trang chủ bỏ hoàn toàn fetch** (theo yêu cầu người dùng sau nhiều lần lỗi HTML thay JSON tại `src/routes/index.tsx`): hardcode mock data, không gọi API. Thiếu dữ liệu chỉ hiện dòng ngắn "Không tải được dữ liệu thực tế. Đang hiển thị dữ liệu mẫu."
- **Mock data chuẩn CLB:** tổng 23.986,1 km (Run 22.698 / Ride 1.104,1 / Swim 184), 14 giải, 2.905 buổi tập, giải tiếp theo **Can Tho Heritage Marathon 2026** (27/12/2026); 8 VĐV với tên minh họa (Nguyễn Văn An, Trần Thị Bích…), lịch tập 7 ngày, biểu đồ 12 tháng; gallery mẫu đủ 3 danh mục. Người dùng đã thắc mắc tại sao tên VĐV khác data thật — giải thích do mock data; khôi phục tên thật cần bật lại fetch (chờ xác nhận).
- **Auth (Supabase):** trang `/auth` dùng Google OAuth (không hoạt động trong Preview) + đăng ký email/mật khẩu với bắt buộc xác nhận email; profile mới ở trạng thái chờ duyệt. Supabase client khởi tạo chịu lỗi (thiếu env → chế độ không đăng nhập).
- DB `auth.users` từng trống hoàn toàn; đã tạo sẵn một tài khoản admin (email `admin@art430.club`), đã kích hoạt, đã duyệt, gắn quyền Admin. **Không lưu mật khẩu/credential nào trong memory.** Preview có thể chặn kết nối đăng nhập → hướng dẫn mở tab trình duyệt riêng.
- Quyền thêm/sửa/xóa ảnh chỉ dành cho **Admin**.
- `npm install` cần `--legacy-peer-deps`; cân nhắc pnpm. Vite nạp env lúc start → khởi động lại dev server khi đổi `.env`. Dev server không tự restart từ phía assistant — hướng dẫn người dùng tải lại Preview.
- Trang Quản trị: 2 tab "Thành viên" và "Banner & Ảnh" (kéo-thả/chọn ảnh, tiêu đề, mô tả, danh mục, thứ tự, tick hiển thị banner, Sửa/Xóa). Khi sửa mock data: tránh để sót đoạn mảng trùng lặp (đã từng xảy ra với `bannerSlides`).
- Cảnh báo nhỏ từ thư viện biểu đồ (thiếu key trong chú giải) — vô hại, chưa sửa.

## Open questions & assumptions

- Người dùng có muốn khôi phục fetch API thật cho trang chủ (để hiện đúng tên VĐV thật) hay giữ mock data — chờ xác nhận; Preview có thể lại lỗi dữ liệu.
- Google OAuth cần cấu hình/URL hợp lệ để chạy ngoài Preview — chưa xác nhận người dùng có muốn bỏ hẳn hay giữ song song với email/mật khẩu.
- Khi chuyển môi trường thật (Google Sheet + DB khả dụng), cần đối chiếu hình dạng dữ liệu thật với mock (bao gồm slide banner); cân nhắc thêm chỉ báo "đang dùng dữ liệu mẫu" cho người dùng cuối (chưa có).
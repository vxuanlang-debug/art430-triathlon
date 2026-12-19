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
- **Hero banner:** ~280px mobile / ~380px desktop, rounded-2xl, gradient tối, auto-carousel 5s (pause on hover), cross-fade + Ken Burns, mũi tên + dots.
- **Micro-animations:** Count-up ~1.2s cho số liệu lớn; card fade-in-up lần lượt.
- **Gallery:** lưới responsive, lọc Giải đấu / Buổi tập / Khoảnh khắc, lightbox toàn màn hình (X hoặc Esc), đặt dưới bảng vàng.

## Decisions, constraints & rationale

- **Trang chủ bỏ hoàn toàn fetch** (theo yêu cầu người dùng sau nhiều lần lỗi "Không tải được dữ liệu CLB: <!doctype html>..."): chuỗi lỗi nằm ở `src/routes/index.tsx` (~dòng 72). Trang chủ giờ hardcode trực tiếp mock data trong `useEffect`/loader, không gọi API nào. Nhánh render in `error.message` đã bị xóa; nếu thiếu dữ liệu chỉ hiện dòng ngắn "Không tải được dữ liệu thực tế. Đang hiển thị dữ liệu mẫu."
- **Mock data chuẩn CLB:** tổng 23.986,1 km (Run 22.698 / Ride 1.104,1 / Swim 184), 14 giải, 2.905 buổi tập, giải tiếp theo **Can Tho Heritage Marathon 2026** (27/12/2026); 8 VĐV (tên/tuần lượng/điểm GP), lịch tập 7 ngày, biểu đồ 12 tháng; gallery dùng ảnh mẫu cả 3 danh mục.
- Người dùng chủ động không muốn chỉnh backend/API thêm cho trang chủ — không tự ý khôi phục fetch mà không hỏi.
- Supabase client khởi tạo chịu lỗi (thiếu env → chế độ không đăng nhập); trang chủ hiển thị thẳng, không chặn đăng nhập; các trang khác (hồ sơ, xếp hạng, quản trị) vẫn yêu cầu đăng nhập.
- Quyền thêm/sửa/xóa ảnh chỉ dành cho **Admin**. Không lưu credential nào trong memory.
- `npm install` cần `--legacy-peer-deps`; cân nhắc pnpm. Vite nạp env lúc start → khởi động lại dev server khi đổi `.env`. Dev server không thể tự restart từ phía assistant — hướng dẫn người dùng tải lại/đóng-mở tab Preview.
- Trang Quản trị: 2 tab "Thành viên" và "Banner & Ảnh" (kéo-thả/chọn ảnh, tiêu đề, mô tả, danh mục, thứ tự, tick hiển thị banner, Sửa/Xóa).

## Open questions & assumptions

- Khi nào khôi phục login check cho trang chủ và fetch API thật (chờ yêu cầu người dùng — hiện bị treo do user yêu cầu hardcode).
- Khi chuyển môi trường thật (Google Sheet + DB khả dụng), cần đối chiếu hình dạng dữ liệu thật với mock; cân nhắc thêm chỉ báo "đang dùng dữ liệu mẫu" cho người dùng cuối (chưa có).
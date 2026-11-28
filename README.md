# TT Mobile Manager V5

PWA (HTML/CSS/JS + IndexedDB). Xem CHANGELOG.md, TEST-REPORT.txt.

## Cập nhật từ V4 (không mất dữ liệu)
1. Sao lưu trước: Quản lý → Sao lưu / Khôi phục → Tải file sao lưu.
2. Thay toàn bộ file trong repository GitHub bằng file trong gói này (commit lên nhánh `main`). Không cần xóa dữ liệu trên máy.
3. Mở ứng dụng, tải lại trang 2 lần (lần đầu tải bản mới, lần sau chạy bản mới). Trên iPhone, nếu vẫn thấy bản cũ: đóng hẳn ứng dụng rồi mở lại.
4. Dữ liệu cũ vẫn còn. Ngày làm việc cũ được xem như thuộc bộ phận Bán hàng. Sổ tiền cũ được gán bộ phận theo mã phiếu (SC… là Sửa chữa, còn lại là Bán hàng).
5. Nếu dùng Supabase: vào SQL Editor, dán và chạy file `migration-v5.sql` MỘT LẦN (nếu cài mới thì chạy `supabase.sql`, đã gồm sẵn phần này). Sau đó mở Quản lý → Đồng bộ trên từng máy, bấm Đồng bộ ngay.

## Cấu hình Supabase (cài mới)
1. supabase.com → New project (chọn vùng Singapore).
2. SQL Editor → dán toàn bộ `supabase.sql` → Run.
3. Project Settings → API: chép Project URL và khóa anon public (không dùng service_role).
4. Authentication → Users → Add user (email, mật khẩu) cho chủ và từng nhân viên; chép UUID.
5. Chạy đoạn "BƯỚC 5" trong `supabase.sql` (bỏ dấu `--`, thay UUID) để tạo cửa hàng và gán quyền chủ; thêm nhân viên bằng dòng mẫu bên dưới.
6. Trong app: Quản lý → Đồng bộ Supabase → đăng nhập trên mỗi máy.

## Dùng hai máy cùng lúc
Mỗi máy chọn bộ phận ở thanh "Kho hàng bán / Kho sửa chữa". Đồng bộ chạy sau mỗi giao dịch và mỗi 60 giây (không phải thời gian thực). Nếu hai máy cùng bán món cuối cùng trong cùng lúc, tồn có thể âm và được gắn cờ để kiểm tra.

## Hạn chế
- Excel xuất `.xls` dạng bảng; PDF qua nút in → Lưu thành PDF.
- Phân quyền nhân viên: máy chủ chặn đọc/ghi sổ ngày và phiếu nhập; phần ẩn giá vốn, lợi nhuận là ở giao diện. Hóa đơn bán nằm chung bảng với giá vốn nên người rành kỹ thuật vẫn có thể đọc.
- Danh mục dịch vụ sửa chữa và hồ sơ đăng nhập lưu trên từng máy, chưa đồng bộ.
- Chưa có: bảo hành, kiểm kho, đối chiếu chuyển khoản.
- PIN chỉ khóa giao diện, không mã hóa dữ liệu.

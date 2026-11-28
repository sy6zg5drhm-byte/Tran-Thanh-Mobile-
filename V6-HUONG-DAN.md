# TT Mobile Manager V6 — bản thử nghiệm

Nâng cấp từ V5, giữ tên IndexedDB và cấu trúc bảng. Không cần migration mới cho các trường JSON bổ sung. Nếu chưa chạy migration V5 thì vẫn cần chạy theo README cũ.

1. Sao lưu JSON từ V5 trên từng thiết bị trước khi cập nhật.
2. Giải nén, tải các file bên trong thư mục lên đúng repository GitHub Pages cũ, thay thế file trùng tên. Không xóa dữ liệu Safari hoặc đổi địa chỉ website.
3. Mở lại website khi có mạng, tải lại trang, đợi service worker cài đặt. Thử tắt mạng, đóng và mở lại ứng dụng. iOS có thể xóa cache/dữ liệu khi thiếu dung lượng; sao lưu thường xuyên.
4. Thử bằng dữ liệu giả: nhận máy, giữ 2 linh kiện, xuất, giao, sửa thông tin, ghi hàng lỗi, bán chuyển khoản, ảnh, lịch sử và đồng bộ.

## Phạm vi và giới hạn
- Thêm các màn hình cảnh báo, lịch sử bán, hàng lỗi, nhận/giao máy và chỉnh thông tin khách, ảnh JPEG nén lưu trong bản ghi JSON. Ảnh dùng cơ chế đồng bộ V5; chưa thử với Supabase thật.
- Số lượng linh kiện có thể sửa khi đang giữ, trước khi xuất. Sau xuất/giao chưa có luồng điều chỉnh linh kiện và tiền an toàn; chỉ sửa thông tin khách và tình trạng máy. Hàng lỗi từ kho khả dụng được trừ đúng; linh kiện đã xuất chưa có luồng chuyển sang lỗi riêng.
- Lịch sử chưa có bộ lọc ngày riêng; chỉ có tìm kiếm phiếu và báo cáo doanh thu theo thời gian. Chưa có kiểm kho thực tế và đồng bộ danh mục dịch vụ.
- Service worker cache bộ mã; IndexedDB lưu giao dịch. Chưa kiểm thử trình duyệt/iPhone thật. Đồng bộ vẫn là cơ chế V5, chưa có giao dịch nguyên tử máy chủ hoặc hàng đợi xung đột an toàn. Hai thiết bị có thể bán vượt tồn khi cùng thao tác. Không dùng cho vận hành đồng thời chính thức trước khi sửa và kiểm thử.
- Quyền Supabase cũ vẫn giữ; chưa bảo vệ giá vốn cấp trường dữ liệu. PIN không mã hóa dữ liệu. Không tạo thêm quyền nhân viên.
- TEST-REPORT-V6.txt là kết quả kiểm thử giả lập, không phải chứng nhận vận hành thực tế.

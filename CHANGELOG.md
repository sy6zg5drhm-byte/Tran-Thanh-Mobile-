# TT Mobile Manager V5 - Danh sách thay đổi

## Phân quyền
- Chỉ còn hai loại tài khoản: chủ cửa hàng và nhân viên. Nhân viên dùng được cả Bán hàng và Sửa chữa.
- Giữ nguyên giới hạn của nhân viên: không xem giá vốn/lợi nhuận/dòng tiền, không vào Sổ hôm nay, Chốt sổ, Công nợ, Sao lưu, Lịch sử kho, và (mới, để khớp quyền máy chủ) Nhập kho.
- Mỗi giao dịch lưu tên người thực hiện (`by`) và thời gian; hiển thị ở Sổ hôm nay, Lịch sử kho và Doanh thu.

## Tách hai bộ phận (Bán hàng / Sửa chữa)
- Công tắc "Kho hàng bán / Kho sửa chữa" ở Tổng quan, Kho hàng, Quản lý; mỗi thiết bị tự chọn, không phụ thuộc loại tài khoản.
- Tách riêng theo bộ phận: kho, nhập hàng, sổ thu chi, công nợ, hàng lỗi, lịch sử kho, mở ca và chốt quỹ (mỗi bộ phận một ca/ngày), doanh thu và lợi nhuận.
- Giao dịch Bán hàng chỉ chọn hàng của kho bán; phiếu sửa chữa chỉ chọn linh kiện của kho sửa chữa.
- Chốt sổ một bộ phận không chặn bộ phận kia.
- Danh mục tách rõ: kho bán (phụ kiện) và kho sửa chữa (linh kiện, vật tư). Mới: danh mục dịch vụ sửa chữa (thêm/xóa/giá trong Cài đặt, chọn ngay trong phiếu sửa).

## Doanh thu
- Một mục duy nhất với 3 tab: Tổng hợp (kèm lịch sử các ngày, bấm vào ngày để xem báo cáo, kể cả ngày đã chốt), Bán hàng, Sửa chữa.

## Giao diện
- Logo mới (hình bạn cung cấp) cho thanh trên, biểu tượng ứng dụng, màn hình chính.
- Thu gọn chữ, khung, khoảng cách; giữ nút tối thiểu 44px; giữ tông navy, xanh nhạt, trắng.

## Sửa lỗi đồng bộ
- Tồn kho giờ được tính từ nhật ký xuất nhập (bất biến, theo mã duy nhất) nên hai máy không còn ghi đè tồn của nhau; ghi trùng không bị cộng/trừ hai lần.
- Con trỏ đồng bộ dùng số thứ tự do máy chủ cấp (`seq`) thay vì giờ của máy, hết lỗi mất bản ghi khi lệch đồng hồ.
- Máy chủ từ chối bản ghi cũ đè bản mới và bỏ qua bản ghi trùng y hệt (hết vòng lặp đồng bộ).
- Nhân viên không còn làm lỗi cả đợt đồng bộ vì không có quyền ghi sổ ngày/phiếu nhập.
- Dữ liệu cũ chưa có dấu thời gian được gắn dấu một lần để được đẩy lên.

## Ngoại tuyến
- Service Worker lưu thêm rev.js, sync.js, logo, kích hoạt ngay khi cập nhật; dữ liệu IndexedDB không bị xóa.

## Giữ nguyên / bỏ
- Giữ toàn bộ chức năng và dữ liệu cũ (cùng phiên bản cơ sở dữ liệu, không cần chuyển đổi).
- Không có in hóa đơn và hồ sơ nhà cung cấp (đúng yêu cầu).

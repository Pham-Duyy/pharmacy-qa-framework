# 🧪 Pharmacy QA Framework
**Advanced Data-Driven Automation Testing & Fuzzing Engine**

---

## 📖 1. Tổng quan Dự án (Overview)
**Pharmacy QA Framework** là một nền tảng kiểm thử tự động (Automation Testing) chuyên sâu, được thiết kế độc lập và tách biệt hoàn toàn khỏi mã nguồn của phần mềm (kiến trúc Micro-QA). Khác với các công cụ kiểm thử hộp đen (Black-box) truyền thống chỉ kiểm tra phản hồi API, framework này can thiệp sâu vào tầng cơ sở dữ liệu (Grey-box/White-box testing) để đảm bảo tính toàn vẹn dữ liệu ở mức cao nhất.

Dự án được ứng dụng thực tiễn để kiểm định Hệ thống Quản lý Nhà thuốc chuẩn GPP, đảm bảo các quy tắc ngặt nghèo về tồn kho, hạn sử dụng và chống xung đột dữ liệu.

---

## 🚀 2. Các Tính năng Đột phá (Key Features)

- **📝 Data-Driven Testing (Kiểm thử hướng dữ liệu):** Toàn bộ kịch bản (Scenario) được viết bằng JSON. Người dùng (QA/Tester) không cần viết code vẫn có thể thiết kế các bài test phức tạp.
- **🛡️ 3-Layer Assertions (Xác thực 3 lớp):**
  1. **HTTP Assertor:** Kiểm tra Mã trạng thái (Status Code), Response Time, và Body Payload.
  2. **Schema Assertor:** Tích hợp `Ajv` để đối chiếu nghiêm ngặt định dạng dữ liệu trả về theo chuẩn JSON Schema.
  3. **Database Assertor:** Truy vấn trực tiếp vào MongoDB bằng Native Driver để kiểm chứng sự thay đổi của dữ liệu (VD: Tồn kho có thực sự bị trừ hay không).
- **⚡ Concurrency Test (Kiểm tra chịu tải & Race Condition):** Giả lập hàng chục/trăm người dùng cùng thao tác lên một dòng dữ liệu (VD: Cùng tranh nhau mua 1 hộp thuốc cuối cùng) để phát hiện lỗ hổng khóa dữ liệu (Row-locking/Atomic update).
- **🐒 Chaos Monkey (Generative Fuzz Testing):** Thuật toán tự sinh (Auto-generate) các bài test hắc búa ngay lúc Runtime. Bơm dữ liệu rác (Số âm, XSS, SQL Injection, Null payload) để đánh sập API, đảm bảo hệ thống bọc lỗi (Validation/Exception Handling) chuẩn mực.

---

## 🏗️ 3. Kiến trúc Hệ thống (Architecture)

Hệ thống bao gồm 3 thực thể hoạt động song song:

1. **Target System (Hệ thống thật - Backend API):** Sản phẩm phần mềm cần được kiểm thử (Ex: Node.js/Express, MongoDB).
2. **Test Engine (Cỗ máy kiểm thử):** Một quy trình Node.js CLI độc lập, nhận cấu hình từ `.env` và kịch bản `JSON`, tự động xác thực (Login JWT) và bắn phá hệ thống thật. Sinh ra báo cáo `test-results.json`.
3. **Report UI (Dashboard Giám sát):** Ứng dụng Frontend React.js + Vite. Trích xuất file kết quả và vẽ các biểu đồ (Recharts) theo dõi trực quan theo thời gian thực (Real-time tracking). Thiết kế theo phong cách Monitoring Dashboard chuyên nghiệp (Dark mode).

---

## 📘 4. Hướng dẫn Sử dụng (User Manual)

### ⚙️ Cấu hình ban đầu
1. Khởi động phần mềm Backend thật của bạn (VD: chạy ở `http://localhost:5001`).
2. Mở file cấu hình `test-engine/.env` và thiết lập kết nối:
   ```env
   API_BASE_URL=http://localhost:5001
   API_LOGIN_ENDPOINT=/api/auth/login
   API_USERNAME=admin@pharmacy.com
   API_PASSWORD=123456

   MONGO_URI=mongodb://127.0.0.1:27017
   MONGO_DB_NAME=data_pharmacy
   ```

### ✍️ Tạo kịch bản Test (Scenario)
Toàn bộ kịch bản nằm trong thư mục `test-engine/scenarios/`. Một file JSON chuẩn gồm 4 phần chính:
- `setup`: Dữ liệu mồi (Seed data) sẽ tự động chèn vào Database trước khi test (VD: Nạp 1 viên thuốc để bán).
- `testCases`: Mảng các bài test. Chứa method (POST, GET), Payload, và bộ Assertions mong đợi.
- `concurrencyTest`: Cấu hình bài test đua lệnh.
- `teardown`: Dọn dẹp Database sau khi test xong.

### 🏃 Thực thi Kiểm thử
Mở 2 cửa sổ Terminal song song:

**Terminal 1 (Bật Dashboard):**
```bash
cd report-ui
npm install
npm run dev
```
*Truy cập: http://localhost:5173*

**Terminal 2 (Chạy Test Engine):**
```bash
cd test-engine
npm install

# 1. Chạy bài test thông thường (Bán thuốc)
npm run test:sell

# 2. Chạy bài test với chế độ tự sinh rác phá hoại (Fuzzing)
npm run test:chaos
```

Ngay sau khi lệnh chạy hoàn tất (chỉ mất vài mili-giây), giao diện Dashboard ở Terminal 1 sẽ tự động chớp nháy và cập nhật kết quả mới nhất với tỷ lệ Pass/Fail cực kỳ sinh động!

---
*Dự án được xây dựng và thiết kế kiến trúc phục vụ cho các tiêu chuẩn chất lượng khắt khe nhất của một kỹ sư phần mềm chuyên nghiệp.*

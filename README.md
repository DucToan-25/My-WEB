# Portfolio Đức Toàn

Website HTML/CSS/JavaScript với API Node.js trên Vercel Functions và PostgreSQL trên Neon.

## Chạy trên máy

1. Cài Node.js 22 và chạy `npm ci`.
2. Tạo `.env.local` từ `.env.example` và điền `DATABASE_URL` của cơ sở dữ liệu Neon.
3. Chạy `npm run db:setup` để tạo bảng và nhập dữ liệu ban đầu.
4. Chạy `npm run dev` rồi mở http://localhost:3000. Máy chủ dev đọc biến môi trường từ hệ điều hành. Để dùng `.env.local` cho cả dev, chạy `node --env-file=.env.local scripts/dev.js`.
5. Chạy `npm test` để kiểm tra logic và các trường hợp API cơ bản.

## Triển khai

1. Kết nối repository GitHub này với một project Vercel, dùng cấu hình trong `vercel.json`.
2. Tạo cơ sở dữ liệu PostgreSQL trên Neon và đặt `DATABASE_URL` trong Environment Variables của project Vercel cho môi trường cần dùng.
3. Dùng cùng chuỗi kết nối trong `.env.local` trên máy và chạy `npm run db:setup` một lần cho cơ sở dữ liệu đó.
4. Triển khai lại project. Kiểm tra `/api/portfolio`, trang chi tiết dự án và gửi một lời nhắn thử qua mục Liên hệ.

## Dữ liệu

`db/schema.sql` định nghĩa các bảng. `db/seed.json` chứa dữ liệu khởi tạo. Chạy lại `db:setup` bổ sung bản ghi còn thiếu và giữ nguyên bản ghi đã có cùng khóa.

Các bảng `projects`, `skills`, `journey` và `faq` điều khiển nội dung hiển thị và câu trả lời chatbot. Có thể chỉnh dữ liệu bằng công cụ SQL của Neon. Lời nhắn được lưu trong `contact_messages` để chủ website đọc trong bảng dữ liệu. Website chưa có trang quản trị và chưa gửi email thông báo tự động.

API gồm `GET /api/portfolio`, `GET /api/project?slug=...`, `POST /api/chat` với trường `question` và `POST /api/contact` với `name`, `email`, `message`. Chatbot tra cứu từ khóa trong bảng `faq` và chưa kết nối mô hình ngôn ngữ. Khi API nội dung không hoạt động, trang chủ giữ nội dung HTML ban đầu.

Trang `yeu/love.html` được giữ nguyên như một trang tĩnh riêng.

Trên Vercel, build production tự tạo bảng và bổ sung dữ liệu ban đầu khi có DATABASE_URL.

## Bảng quản trị và tích hợp

Chạy `npm run owner` để mở bảng quản trị cục bộ tại http://localhost:3100. Đặt `DATABASE_URL` của Neon trong `.env.local` trước khi chạy. Bảng quản trị hiển thị lượt tải trang chủ trong 30 ngày, cho phép thêm và sửa dự án, xem 200 lời nhắn gần nhất và đánh dấu đã đọc. Trang quản trị chạy trên máy chủ của bạn và không được xuất ra thư mục dist.

Trên Vercel, đặt `GEMINI_API_KEY` và tùy chọn `GEMINI_MODEL` để chatbot dùng Google Gemini API. Khi chưa có khóa hoặc khi mô hình không trả lời, chatbot tra cứu FAQ. Câu hỏi được gửi đến Google Gemini khi tích hợp bật.

Để nhận email qua Resend, đặt `RESEND_API_KEY`, `NOTIFICATION_EMAIL` và `NOTIFICATION_FROM` trong Vercel. Địa chỉ gửi cần được Resend chấp nhận. Lời nhắn vẫn được lưu khi gửi thông báo thất bại. Triển khai lại sau khi thay đổi biến môi trường.

Lượt xem đếm số lần tải trang chủ, gồm cả tải lại. Ngày được tính theo UTC.

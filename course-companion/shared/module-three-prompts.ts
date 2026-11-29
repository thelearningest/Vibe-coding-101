// Module 3 has two learner prompts, one for each moment. Every screen shown at
// that moment (lesson scene, Practice screen, Teacher window) copies the same text.
export const moduleThreeFirstBuildPrompt = 'Bắt đầu Module 3. Hãy dùng năm tài liệu planning đã duyệt để xây bản portfolio đầu tiên theo implementation plan. Chạy website và gửi tôi đường dẫn để xem trên trình duyệt. Sau khi gửi đường dẫn, hãy kết thúc phản hồi bằng đúng câu này: “Khi thấy portfolio hiện lên, bạn hãy bấm **Quay lại bài học** trong teacher agent để học tiếp.”'

export const moduleThreeLocalFilesInstruction = 'Giữ các tệp hướng dẫn và tài liệu lập kế hoạch của khóa học trên máy. Khi commit, chỉ chọn những tệp thuộc phiên bản website cần đưa lên GitHub.'

// The final Practice: the agent checks links, buttons and layout against the PRD and reports; the learner
// reviews the look and message, then has the agent commit and push.
export const moduleThreeFinishPrompt = 'Hãy kiểm tra portfolio theo PRD giúp tôi. Bạn tự bấm thử mọi liên kết và nút, xem hình ảnh có hiện đủ không, và xem trang trên cả máy tính lẫn điện thoại. Nếu thấy lỗi, hãy sửa rồi ghi rõ đã sửa gì. Sau đó gửi tôi một danh sách ngắn: bạn đã kiểm tra gì và kết quả ra sao. Gửi cho tôi 1-3 thành phần quan trọng trong portfolio mà bạn nghĩ tôi nên xem lại. Hỏi tôi một số câu hỏi ngắn giúp tôi kiểm tra lại nội dung của portfolio, xem nó có đạt được mục đích tôi muốn hay không. Tiếp theo, tôi sẽ xem giao diện và thông điệp của portfolio rồi báo bạn chỗ cần chỉnh. Khi tôi nói đã hài lòng, hãy chạy kiểm tra build, rồi commit và push phiên bản này lên GitHub.'
  + ' ' + moduleThreeLocalFilesInstruction

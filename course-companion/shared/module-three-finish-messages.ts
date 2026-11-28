import type { ModuleThreeFinishCheckResult } from './contracts'

// Learner messages for the Module 3 finish check, shared by the review result and the Triết window.
// uncommitted, not-pushed and unavailable are approved copy; no-remote and different-repository
// are drafts awaiting owner approval (they only appear if the folder's GitHub link was changed).
export const moduleThreeFinishMessages: Record<Exclude<ModuleThreeFinishCheckResult['status'], 'passed'>, string> = {
  uncommitted: 'Thư mục portfolio vẫn còn thay đổi chưa commit. Hãy nhờ agent commit và push phiên bản này lên GitHub, rồi bấm lại Hoàn thành bài tập.',
  'not-pushed': 'Repo đã có trên GitHub nhưng còn thay đổi mới chưa đưa lên. Hãy nhờ agent push phiên bản mới nhất rồi kiểm tra lại.',
  'no-remote': 'Thư mục portfolio chưa gắn với repo GitHub nào. Hãy nhờ agent push portfolio lên repo bạn đã tạo ở bài thực hành GitHub, rồi bấm lại Hoàn thành bài tập.',
  'different-repository': 'Thư mục portfolio đang gắn với một repo khác repo bạn đã kiểm tra ở bài thực hành GitHub. Hãy hỏi agent portfolio đã được đưa lên repo nào.',
  unavailable: 'Chưa đọc được thư mục portfolio của bạn. Hãy đóng rồi mở lại Course Companion, sau đó kiểm tra lại.'
}

export const moduleThreeFinishPassed = 'Phiên bản portfolio mới nhất của bạn đã có trên GitHub.'

import type { ModuleThreeFinishCheckResult } from './contracts'
import { moduleThreeLocalFilesInstruction } from './module-three-prompts'

// Learner messages for the Module 3 finish check, shared by the review result and the Triết window.
// uncommitted, not-pushed and unavailable are approved copy; no-remote and different-repository
// are drafts awaiting owner approval (they only appear if the folder's GitHub link was changed).
export const moduleThreeFinishMessages: Record<Exclude<ModuleThreeFinishCheckResult['status'], 'passed'>, string> = {
  uncommitted: 'Thư mục portfolio vẫn còn thay đổi chưa commit. Hãy nhờ agent commit và push phiên bản này lên GitHub, rồi bấm lại Hoàn thành bài tập.',
  'not-pushed': 'Repo đã có trên GitHub nhưng còn thay đổi mới chưa đưa lên. Hãy nhờ agent push phiên bản mới nhất rồi kiểm tra lại.',
  'no-remote': 'Thư mục portfolio chưa gắn với repo GitHub nào. Hãy nhờ agent push portfolio lên repo bạn đã tạo ở bài thực hành GitHub, rồi bấm lại Hoàn thành bài tập.',
  'different-repository': 'Thư mục portfolio đang gắn với một repo khác repo bạn đã kiểm tra ở bài thực hành GitHub. Hãy hỏi agent portfolio đã được đưa lên repo nào.',
  'missing-repository': 'Course Companion chưa lưu link repo GitHub của portfolio. Dán link repo bạn đã dùng để app kiểm tra và lưu lại.',
  unavailable: 'Chưa đọc được thư mục portfolio của bạn. Hãy đóng rồi mở lại Course Companion, sau đó kiểm tra lại.'
}

export const moduleThreeFinishPassed = 'Phiên bản portfolio mới nhất của bạn đã có trên GitHub.'

// Shown in the Triết window when files are not committed, around the list of up to five paths.
export const moduleThreeUncommittedCopy = {
  lead: 'Thư mục portfolio vẫn còn thay đổi chưa commit.',
  listLabel: 'Các tệp chưa commit:',
  more: (count: number) => `và ${count} tệp khác`,
  action: 'Để review lại các tệp này, hãy sao chép prompt dưới đây để gửi Codex'
} as const

/** The prompt the learner copies to have the agent sort out the uncommitted files, with the listed paths. */
export function moduleThreeCleanupPrompt(files: readonly string[]): string {
  return 'Thư mục portfolio còn những tệp chưa commit. Hãy xem từng tệp: tệp nào thuộc website thì commit, tệp tạm thì xoá hoặc thêm vào .gitignore. Không commit tệp chứa secret hay thông tin riêng tư. '
    + moduleThreeLocalFilesInstruction + ' Xong thì push lên GitHub và báo cho tôi.'
    + '\n\nCác tệp chưa commit:\n' + files.map((file) => `- ${file}`).join('\n')
}

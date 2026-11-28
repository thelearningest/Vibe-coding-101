import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { finishCheckMarks } from '../src/renderer/src/components/module-three-finish-marks'
import { moduleThreeCleanupPrompt, moduleThreeFinishMessages, moduleThreeFinishPassed, moduleThreeUncommittedCopy } from '../shared/module-three-finish-messages'
import { moduleThreeFinishPrompt } from '../shared/module-three-prompts'

const renderer = resolve(process.cwd(), 'src', 'renderer', 'src')
const read = (...path: string[]) => readFile(resolve(renderer, ...path), 'utf8')

describe('Module 3 finish in the Triết window', () => {
  it('marks only the checks the app reached', () => {
    expect(finishCheckMarks(undefined)).toEqual(['idle', 'idle'])
    expect(finishCheckMarks('passed')).toEqual(['pass', 'pass'])
    expect(finishCheckMarks('uncommitted')).toEqual(['fail', 'idle'])
    expect(finishCheckMarks('not-pushed')).toEqual(['pass', 'fail'])
    expect(finishCheckMarks('no-remote')).toEqual(['pass', 'fail'])
    expect(finishCheckMarks('different-repository')).toEqual(['pass', 'fail'])
    expect(finishCheckMarks('unavailable')).toEqual(['idle', 'idle'])
  })

  it('uses the approved learner copy', () => {
    expect(moduleThreeFinishPrompt).toBe('Hãy cùng tôi kiểm tra lại portfolio theo PRD. Tôi sẽ thử website và báo cho bạn chỗ nào cần sửa. Khi tôi nói đã hài lòng, hãy chạy kiểm tra build, rồi commit và push phiên bản này lên GitHub.')
    expect(moduleThreeFinishMessages.uncommitted).toBe('Thư mục portfolio vẫn còn thay đổi chưa commit. Hãy nhờ agent commit và push phiên bản này lên GitHub, rồi bấm lại Hoàn thành bài tập.')
    expect(moduleThreeFinishPassed).toBe('Phiên bản portfolio mới nhất của bạn đã có trên GitHub.')
    expect(moduleThreeUncommittedCopy.listLabel).toBe('Các tệp chưa commit:')
    expect(moduleThreeUncommittedCopy.action).toBe('Để review lại các commits này, hãy sao chép prompt dưới đây để gửi Codex')
    expect(moduleThreeCleanupPrompt(['about.html', 'ảnh thử.png'])).toBe('Thư mục portfolio còn những tệp chưa commit. Hãy xem từng tệp: tệp nào thuộc website thì commit, tệp tạm thì xoá hoặc thêm vào .gitignore. Không commit tệp chứa secret hay thông tin riêng tư. Xong thì push lên GitHub và báo cho tôi.\n\nCác tệp chưa commit:\n- about.html\n- ảnh thử.png')
    expect(moduleThreeUncommittedCopy.more(3)).toBe('và 3 tệp khác')
  })

  it('checks with one button and moves focus to the result', async () => {
    const panel = await read('components', 'ModuleThreeFinishPanel.tsx')
    expect(panel).toContain("api.finishModuleThreePractice()")
    expect(panel).toContain("'Đang kiểm tra portfolio…' : 'Hoàn thành bài tập'")
    expect(panel).toContain('role="alert"')
    expect(panel).toContain('uncommitted.files.map((file) => <li key={file}><code>{file}</code></li>)')
    expect(panel).toContain('prompt={moduleThreeCleanupPrompt(uncommitted.files)}')
    expect(panel).toContain('target?.focus({ preventScroll: true })')
  })

  it('replaces Triết\'s review button and progress list only for the app-checked Practice', async () => {
    const teacher = await read('components', 'TeacherWorkspace.tsx')
    expect(teacher).toContain('isAppCheckedPortfolioBuild(workspace.activePractice) && !firstBuild')
    expect(teacher).toContain("moduleThreeFinish ? 'Đang hoàn thành portfolio'")
    expect(teacher).toContain("'Khi hài lòng với portfolio, bấm Hoàn thành bài tập.'")
    expect(teacher).toContain('{workspace && !moduleThreeFinish ? (')
    expect(teacher).toContain('moduleThreeFinishPrompt')
    expect(await read('components', 'PracticeSuccess.tsx')).toContain("'m3-portfolio-build': 'Phiên bản portfolio mới nhất của bạn đã có trên GitHub.'")
  })
})

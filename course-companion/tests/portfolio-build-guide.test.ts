import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { getPracticeIntroduction } from '../src/renderer/src/components/practice-introduction-copy'

const components = resolve(process.cwd(), 'src', 'renderer', 'src', 'components')

describe('Module 3 Practice guide', () => {
  it('mirrors the Module 2 guide with one illustrated tab per Practice step', async () => {
    const [guide, brief] = await Promise.all([
      readFile(resolve(components, 'PortfolioBuildGuide.tsx'), 'utf8'),
      readFile(resolve(components, 'PracticeBrief.tsx'), 'utf8')
    ])
    const labels = ['Mở bản đầu', 'Đối chiếu PRD', 'Sửa lỗi', 'Push và hoàn thành']
    expect(getPracticeIntroduction('m3-portfolio-build')!.steps).toHaveLength(labels.length)
    for (const label of labels) expect(guide).toContain(`['${label}',`)
    expect(guide).toContain('className="planning-guide build-guide"')
    expect(guide).toContain('<figcaption aria-live="polite">{introduction.steps[step]}</figcaption>')
    expect(guide).toContain('<PracticeStartPrompt practiceId="m3-portfolio-build" prompt={prompt} guideActions={finishControls} />')
    expect(guide).toContain('{!prompt && finishControls}')
    // The Triết window picture comes before the copy button, and the finish hint before the task button.
    expect(guide.indexOf('build-guide__triet-shot')).toBeLessThan(guide.indexOf('<PracticeStartPrompt'))
    expect(guide).toContain('Bấm hoàn thành bài tập khi nào bạn thấy hài lòng với portfolio và sẵn sàng để đăng nó lên mạng.</p>\n    {controls}')
    expect(guide).not.toContain('Duyệt website')
    // Nothing is shown under the task button: the Practice is finished in the Triết window.
    expect(brief).toContain('{!firstBuild && !buildGuide && (!introduction || hasRequestedPractice) ? <PracticeProgress')
    expect(brief).not.toContain('practice-task-note')
    expect(brief).toContain("const buildGuide = identity.practiceId === 'm3-portfolio-build' && !firstBuild && Boolean(introduction)")
    expect(brief).toContain("{planningPractice ? 'Module 2' : 'Module 3'}")
  })
})

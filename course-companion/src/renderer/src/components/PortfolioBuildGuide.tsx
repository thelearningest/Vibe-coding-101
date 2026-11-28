import { useState, type ReactNode } from 'react'
import trietFinishImage from '../assets/lesson-visuals/m3-triet-finish-button.png'
import { PracticeStartPrompt } from './PracticeStartPrompt'
import type { Introduction } from './practice-introduction-copy'
import './portfolio-planning-guide.css'
import './portfolio-build-guide.css'

// Mirrors the Module 2 planning guide: one illustrated window, one tab per Practice step.
const scenes = [
  ['Mở bản đầu', 'Trình duyệt / localhost'],
  ['Đối chiếu PRD', 'Portfolio / planning'],
  ['Sửa lỗi', 'Codex / Portfolio'],
  ['Push và hoàn thành', 'Codex / GitHub']
] as const

function DraftSite({ compact = false }: { compact?: boolean }) {
  return (
    <div className={'draft-site' + (compact ? ' is-compact' : '')} aria-hidden="true">
      <div className="draft-nav"><b /><span /><span /><span /></div>
      <div className="draft-hero"><i /><i /><i /></div>
      <div className="draft-cards"><span /><span /></div>
    </div>
  )
}

export function PortfolioBuildGuide({ introduction, controls, prompt }: {
  introduction: Introduction
  controls: ReactNode
  prompt?: string
}) {
  const [step, setStep] = useState(0)
  const finishControls = <>
    <p className="build-guide__finish-hint">Bấm hoàn thành bài tập khi nào bạn thấy hài lòng với portfolio và sẵn sàng để đăng nó lên mạng.</p>
    {controls}
  </>
  const previousScene = scenes[step - 1]
  const nextScene = scenes[step + 1]
  return (
    <div className="planning-guide build-guide">
      <h1 id="practiceObjective">{introduction.title}</h1>
      <nav aria-label="Chọn hình hướng dẫn">
        {scenes.map(([label], index) => <button key={label} type="button" className="step"
          aria-current={index === step ? 'step' : undefined} onClick={() => setStep(index)}>
          <span>{index + 1}</span>{label}
        </button>)}
      </nav>
      <figure>
        <div className="desk"><div className="window">
          <div className="bar"><i /><i /><i /><span>{scenes[step]?.[1]}</span><small>Minh họa</small></div>
          {step === 0 && <div className="browser-view"><DraftSite /></div>}
          {step === 1 && <div className="papers">
            <article className="paper">
              <small>PRD.md</small>
              <strong>Yêu cầu cho website</strong>
              <ul className="prd-checks">
                <li className="is-pass">Người xem mở được dự án từ trang chủ.</li>
                <li className="is-fail">Nút liên hệ mở đúng email.</li>
              </ul>
            </article>
            <DraftSite compact />
          </div>}
          {step === 2 && <div className="chat">
            <div className="bubble bug-report">
              <span className="bug-shot" aria-hidden="true"><DraftSite compact /></span>
              <p>Mình bấm nút liên hệ. Mong đợi: mở email. Thực tế: không có gì xảy ra.</p>
            </div>
            <div className="speaker"><span className="logo" aria-hidden="true">›_</span>Codex</div>
            <p className="question">Đã sửa xong. Bạn thử bấm lại đúng nút đó nhé.</p>
          </div>}
          {step === 3 && <div className="submit-view">
            <div className="commit-view">
              <span className="commit-line"><i aria-hidden="true" /><code>a1b2c3d</code> Phiên bản portfolio hoàn chỉnh</span>
              <span className="commit-line is-earlier"><i aria-hidden="true" /><code>9f8e7d6</code> Bản đầu của portfolio</span>
            </div>
            <div className="remote">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" /></svg>
              <b>Đã push lên GitHub</b>
            </div>
          </div>}
        </div>
          <div className="build-scene-arrows">
            <button type="button" className="previous" aria-label={previousScene?.[0] ?? scenes[0][0]}
              disabled={!previousScene} onClick={() => setStep(step - 1)} />
            <button type="button" className="next" aria-label={nextScene?.[0] ?? scenes[3][0]}
              disabled={!nextScene} onClick={() => setStep(step + 1)} />
          </div>
        </div>
        <figcaption aria-live="polite">{introduction.steps[step]}</figcaption>
      </figure>
      <figure className="build-guide__triet-shot">
        <img src={trietFinishImage} alt="Cửa sổ Triết với nút Hoàn thành bài tập được khoanh vàng" />
      </figure>
      <PracticeStartPrompt practiceId="m3-portfolio-build" prompt={prompt} guideActions={finishControls} />
      {!prompt && finishControls}
    </div>
  )
}

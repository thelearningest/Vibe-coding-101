import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { CourseCompanionApi, ModuleThreeFinishCheckResult, PracticeWorkspaceView } from '../../../../shared/contracts'
import { moduleThreeCleanupPrompt, moduleThreeFinishMessages, moduleThreeUncommittedCopy as uncommittedCopy } from '../../../../shared/module-three-finish-messages'
import { PracticeStartPrompt } from './PracticeStartPrompt'
import { finishCheckMarks } from './module-three-finish-marks'
import './module-three-finish-panel.css'

type Props = {
  /** The two checklist titles from the Practice definition, in check order. */
  criteria: readonly string[]
  /** A pass already saved for this run, for example after reopening the window. */
  passed: boolean
  disabled?: boolean
  api?: Pick<CourseCompanionApi, 'finishModuleThreePractice'>
  onWorkspaceChange: (workspace: PracticeWorkspaceView) => void
  onBusyChange?: (busy: boolean) => void
  /** The app's usual success block with its return action, shown under the button once passed. */
  success?: ReactNode
}

// Module 3 Practice 3.0.0 in the Triết window: the app checks the portfolio folder, not Triết.
export function ModuleThreeFinishPanel({ criteria, passed, disabled = false, api, onWorkspaceChange, onBusyChange, success }: Props) {
  const [busy, setBusy] = useState(false)
  const [check, setCheck] = useState<ModuleThreeFinishCheckResult | null>(null)
  const resultRef = useRef<HTMLDivElement>(null)
  const successRef = useRef<HTMLDivElement>(null)
  const status = passed ? 'passed' : check?.status
  const marks = finishCheckMarks(status)
  const message = status && status !== 'passed' && status !== 'uncommitted' ? moduleThreeFinishMessages[status] : ''
  const uncommitted = check?.status === 'uncommitted' && !passed ? check : null

  useEffect(() => {
    if (!check) return
    const target = check.status === 'passed'
      ? successRef.current?.querySelector<HTMLElement>('.practice-success') : resultRef.current
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [check])

  const finish = async () => {
    if (!api?.finishModuleThreePractice || busy || disabled) return
    setBusy(true)
    onBusyChange?.(true)
    setCheck(null)
    try {
      const result = await api.finishModuleThreePractice()
      if (result.workspace) onWorkspaceChange(result.workspace)
      setCheck(result.check)
    } catch {
      setCheck({ status: 'unavailable' })
    } finally {
      setBusy(false)
      onBusyChange?.(false)
    }
  }

  return (
    <div className="module-three-finish">
      <ul className="module-three-finish__checks" aria-label="Điều kiện hoàn thành">
        {criteria.map((title, index) => {
          const mark = marks[index] ?? 'idle'
          return (
            <li className={`is-${mark}`} key={title}>
              <span className="module-three-finish__mark" aria-hidden="true">{mark === 'pass' ? '✓' : mark === 'fail' ? '!' : ''}</span>
              <span>{title}</span>
              <span className="module-three-finish__sr">{mark === 'pass' ? 'Đạt' : mark === 'fail' ? 'Chưa đạt' : 'Chưa kiểm tra'}</span>
            </li>
          )
        })}
      </ul>
      <button className={'pixel-review-primary' + (busy ? ' is-busy' : '')} type="button" aria-busy={busy}
        disabled={busy || disabled || !api?.finishModuleThreePractice} onClick={() => void finish()}>
        {busy ? <span className="pixel-review-spinner" aria-hidden="true" /> : null}
        {busy ? 'Đang kiểm tra portfolio…' : 'Hoàn thành bài tập'}
      </button>
      {uncommitted ? (
        <div className="module-three-finish__result" ref={resultRef} tabIndex={-1} role="alert">
          <p>{uncommittedCopy.lead}</p>
          <p>{uncommittedCopy.listLabel}</p>
          <ul className="module-three-finish__files">
            {uncommitted.files.map((file) => <li key={file}><code>{file}</code></li>)}
            {uncommitted.total > uncommitted.files.length
              ? <li>{uncommittedCopy.more(uncommitted.total - uncommitted.files.length)}</li> : null}
          </ul>
          <p>{uncommittedCopy.action}</p>
          <PracticeStartPrompt practiceId="m3-portfolio-build" prompt={moduleThreeCleanupPrompt(uncommitted.files)} />
        </div>
      ) : message ? <div className="module-three-finish__result" ref={resultRef} tabIndex={-1} role="alert"><p>{message}</p></div> : null}
      {passed && success ? <div ref={successRef}>{success}</div> : null}
    </div>
  )
}

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { CourseCompanionApi, ModuleThreeFinishCheckResult, PortfolioGitHubCheckResult, PracticeWorkspaceView } from '../../../../shared/contracts'
import { moduleThreeCleanupPrompt, moduleThreeFinishMessages, moduleThreeUncommittedCopy as uncommittedCopy } from '../../../../shared/module-three-finish-messages'
import { PracticeStartPrompt } from './PracticeStartPrompt'
import { finishCheckMarks } from './module-three-finish-marks'
import { githubCheckMessages } from './github-practice-copy'
import './module-three-finish-panel.css'

const repositoryRecoveryErrors = {
  ...githubCheckMessages,
  'no-remote': 'Hãy nhờ agent push portfolio lên repo GitHub của bạn, rồi thử lại.',
  unavailable: 'Chưa kiểm tra và lưu được link. Hãy thử lại.'
}

type Props = {
  /** The two checklist titles from the Practice definition, in check order. */
  criteria: readonly string[]
  /** A pass already saved for this run, for example after reopening the window. */
  passed: boolean
  disabled?: boolean
  api?: Pick<CourseCompanionApi, 'finishModuleThreePractice' | 'recoverModuleThreeGitHubRepository'>
  onWorkspaceChange: (workspace: PracticeWorkspaceView) => void
  onBusyChange?: (busy: boolean) => void
  /** The app's usual success block with its return action, shown under the button once passed. */
  success?: ReactNode
}

// Module 3 Practice 3.0.0 in the Triết window: the app checks the portfolio folder, not Triết.
export function ModuleThreeFinishPanel({ criteria, passed, disabled = false, api, onWorkspaceChange, onBusyChange, success }: Props) {
  const [pending, setPending] = useState<'finish' | 'repository' | null>(null)
  const [check, setCheck] = useState<ModuleThreeFinishCheckResult | null>(null)
  const [link, setLink] = useState('')
  const [repositoryResult, setRepositoryResult] = useState<PortfolioGitHubCheckResult | null>(null)
  const linkId = useId()
  const finishRef = useRef<HTMLButtonElement>(null)
  const resultRef = useRef<HTMLDivElement>(null)
  const successRef = useRef<HTMLDivElement>(null)
  const busy = pending !== null
  const status = passed ? 'passed' : check?.status
  const marks = finishCheckMarks(status)
  const message = status && status !== 'passed' && status !== 'uncommitted' ? moduleThreeFinishMessages[status] : ''
  const uncommitted = check?.status === 'uncommitted' && !passed ? check : null
  const repositorySaved = repositoryResult?.status === 'passed'
  const repositoryError = repositoryResult && repositoryResult.status !== 'passed'
    ? repositoryRecoveryErrors[repositoryResult.status] : ''

  useEffect(() => {
    if (!check) return
    const target = check.status === 'passed'
      ? successRef.current?.querySelector<HTMLElement>('.practice-success') : resultRef.current
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [check])

  useEffect(() => {
    if (repositorySaved && !busy) finishRef.current?.focus()
  }, [repositorySaved, busy])

  const finish = async () => {
    if (!api?.finishModuleThreePractice || busy || disabled) return
    setPending('finish')
    onBusyChange?.(true)
    setCheck(null)
    setRepositoryResult(null)
    try {
      const result = await api.finishModuleThreePractice()
      if (result.workspace) onWorkspaceChange(result.workspace)
      setCheck(result.check)
    } catch {
      setCheck({ status: 'unavailable' })
    } finally {
      setPending(null)
      onBusyChange?.(false)
    }
  }

  const recoverRepository = async (event: FormEvent) => {
    event.preventDefault()
    if (!api?.recoverModuleThreeGitHubRepository || !link.trim() || busy || disabled) return
    setPending('repository')
    setRepositoryResult(null)
    onBusyChange?.(true)
    try {
      setRepositoryResult(await api.recoverModuleThreeGitHubRepository(link))
    } catch {
      setRepositoryResult({ status: 'unavailable' })
    } finally {
      setPending(null)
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
      <button className={'pixel-review-primary' + (pending === 'finish' ? ' is-busy' : '')} type="button" aria-busy={pending === 'finish'}
        ref={finishRef} disabled={busy || disabled || !api?.finishModuleThreePractice} onClick={() => void finish()}>
        {pending === 'finish' ? <span className="pixel-review-spinner" aria-hidden="true" /> : null}
        {pending === 'finish' ? 'Đang kiểm tra portfolio…' : 'Hoàn thành bài tập'}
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
      ) : status === 'missing-repository' ? (
        <div className="module-three-finish__result" ref={resultRef} tabIndex={-1}>
          {repositorySaved ? <p role="status">Đã lưu link repo GitHub. Bấm Hoàn thành bài tập để kiểm tra lại.</p> : <>
            <p role="alert">{message}</p>
            <form className="module-three-finish__repository" noValidate onSubmit={(event) => void recoverRepository(event)}>
              <label htmlFor={linkId}>Link repo GitHub</label>
              <input id={linkId} type="url" inputMode="url" autoComplete="off" spellCheck={false} maxLength={2048}
                placeholder="https://github.com/ten-tai-khoan/portfolio" value={link} disabled={busy || disabled}
                onChange={(event) => { setLink(event.target.value); setRepositoryResult(null) }} />
              <button className="pixel-review-primary" type="submit" aria-busy={pending === 'repository'}
                disabled={!link.trim() || busy || disabled || !api?.recoverModuleThreeGitHubRepository}>
                {pending === 'repository' ? 'Đang kiểm tra…' : 'Kiểm tra và lưu link'}
              </button>
              {repositoryError ? <p role="alert">{repositoryError}</p> : null}
            </form>
          </>}
        </div>
      ) : message ? <div className="module-three-finish__result" ref={resultRef} tabIndex={-1} role="alert"><p>{message}</p></div> : null}
      {passed && success ? <div ref={successRef}>{success}</div> : null}
    </div>
  )
}

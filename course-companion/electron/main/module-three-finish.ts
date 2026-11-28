import {
  isAppCheckedPortfolioBuild,
  portfolioBuildVersion,
  type ModuleThreeFinishCheckResult,
  type ModuleThreeFinishResult,
  type PortfolioPackageApprovalRequest,
  type PracticeIdentity,
  type PracticeReviewSuccess,
  type PracticeWorkspaceView
} from '../../shared/contracts'

export type ModuleThreeFinishDependencies = {
  check: () => Promise<ModuleThreeFinishCheckResult>
  courseRunId: () => Promise<string | null>
  loadWorkspace: (identity: PracticeIdentity) => Promise<PracticeWorkspaceView>
  approve: (request: PortfolioPackageApprovalRequest) => Promise<PracticeWorkspaceView>
  review: () => Promise<PracticeReviewSuccess>
}

const identity = { practiceId: 'm3-portfolio-build', practiceVersion: portfolioBuildVersion } as const
const unavailable = { check: { status: 'unavailable' } } as const satisfies ModuleThreeFinishResult

/**
 * "Hoàn thành bài tập" in the Triết window. Checks the portfolio folder first and saves nothing
 * when it fails. When it passes, the click counts as accepting the current website: the app
 * records that approval, then runs the review, which repeats the same check before saving.
 */
export async function finishModuleThreePractice(deps: ModuleThreeFinishDependencies): Promise<ModuleThreeFinishResult> {
  const check = await deps.check()
  if (check.status !== 'passed') return { check }
  try {
    const courseRunId = await deps.courseRunId()
    const workspace = await deps.loadWorkspace(identity)
    const active = workspace.activePractice
    const packageView = workspace.portfolioPackage
    if (!courseRunId || !active || !isAppCheckedPortfolioBuild(active)
      || packageView?.kind !== 'build' || !packageView.ready || !packageView.sourceDigest) return unavailable
    if (workspace.review?.status === 'passed') return { check, workspace }
    await deps.approve({
      runId: active.runId, generation: active.generation, practiceId: active.practiceId,
      practiceVersion: active.practiceVersion, courseRunId, sourceDigest: packageView.sourceDigest, approveWebsite: true
    })
    const reviewed = await deps.review()
    if (reviewed.workspace.review?.status === 'passed') return { check, workspace: reviewed.workspace }
    // The folder changed between the two checks: report what it shows now. If it passes again,
    // something else blocked the review, so do not claim a result.
    const latest = await deps.check()
    return latest.status === 'passed' ? { ...unavailable, workspace: reviewed.workspace } : { check: latest, workspace: reviewed.workspace }
  } catch {
    return unavailable
  }
}

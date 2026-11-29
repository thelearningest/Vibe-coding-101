import { resolve } from 'node:path'
import { portfolioPackageArtifactPaths, type LearnerProgress } from '../../shared/contracts'
import { portfolioAgentsFileName } from '../../shared/portfolio-agents-template'

export const portfolioReferenceScreenshotPath = /^planning\/reference\/screenshots\/[^/]+\.(?:png|jpe?g|webp)$/i

export function recordedPortfolioPlanningHandoff(progress: LearnerProgress, workspaceRoot?: string) {
  const receipt = progress.practiceCompletions.findLast((item) => item.courseRunId === progress.courseRunId
    && item.practiceId === 'm2-portfolio-planning' && item.checkpointId === 'm2-portfolio-complete'
    && item.practiceVersion === '2.0.0' && item.portfolioPlanningHandoff?.schemaVersion === 2)
  const handoff = receipt?.portfolioPlanningHandoff
  if (handoff?.schemaVersion !== 2 || (workspaceRoot && resolve(workspaceRoot) !== resolve(handoff.workspace.canonicalPath))) return null
  return handoff
}

export function portfolioLocalPaths(reviewedArtifactPaths: readonly string[] = []): ReadonlySet<string> {
  return new Set([
    portfolioAgentsFileName,
    ...portfolioPackageArtifactPaths,
    ...reviewedArtifactPaths.filter((path) => portfolioReferenceScreenshotPath.test(path))
  ])
}

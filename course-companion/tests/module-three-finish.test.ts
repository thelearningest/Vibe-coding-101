import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { finishModuleThreePractice } from '../electron/main/module-three-finish'
import { checkModuleThreeFinish } from '../electron/main/portfolio-github-check'
import { CodexConfigurationEvidenceAdapter } from '../electron/main/codex-configuration-evidence-adapter'
import { PlanningPackageEvidenceAdapter } from '../electron/main/planning-package-evidence-adapter'
import { PortfolioBuildEvidenceAdapter } from '../electron/main/portfolio-build-evidence-adapter'
import { PortfolioPlanningEvidenceAdapter } from '../electron/main/portfolio-planning-evidence-adapter'
import { currentPortfolioPackageApproval, portfolioPackageIsReady } from '../electron/main/portfolio-package-state'
import { buildPracticeReviewEnvelope } from '../electron/main/practice-review-context'
import { PracticeCoordinator } from '../electron/main/practice-coordinator'
import { PracticeDefinitionRepository } from '../electron/main/practice-definition-repository'
import { PracticeEvidenceAdapterRegistry } from '../electron/main/practice-evidence-adapter-registry'
import { PracticeReviewService } from '../electron/main/practice-review-service'
import { PracticeRunRepository, defaultPracticeWorkspaceRecord } from '../electron/main/practice-run-repository'
import { ProgressRepository } from '../electron/main/progress-repository'
import type { ModuleThreeFinishCheckResult } from '../shared/contracts'
import { moduleThreeFinishMessages } from '../shared/module-three-finish-messages'
import { buildRun, writeBuildPackage } from './fixtures/portfolio-build-fixture'

const roots: string[] = []
afterEach(async () => { await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true }))) })

function git(root: string, ...args: string[]) {
  return execFileSync('git', args, {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.invalid',
      GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.invalid' }
  })
}

/** A Module 3 portfolio on 3.0.0: committed, linked to GitHub and (by default) pushed. */
async function fixture({ version = '3.0.0', records = false }: { version?: string; records?: boolean } = {}) {
  const root = await mkdtemp(join(tmpdir(), 'module-three-finish-')); roots.push(root)
  const workspace = join(root, 'portfolio'); await mkdir(workspace)
  await writeBuildPackage(workspace)
  // 3.0.0 never asks Codex for the three records; prove they are not needed.
  if (!records) await rm(join(workspace, 'evidence'), { recursive: true, force: true })
  git(workspace, 'init', '--quiet', '--initial-branch=main')
  git(workspace, 'add', '-A')
  git(workspace, 'commit', '--quiet', '-m', 'Portfolio')
  git(workspace, 'remote', 'add', 'origin', 'https://github.com/an/portfolio.git')
  const push = () => git(workspace, 'update-ref', 'refs/remotes/origin/main', 'HEAD')
  push()

  const definitions = new PracticeDefinitionRepository(join(process.cwd(), '..', 'pilot-workspace/course/practices'))
  const definition = await definitions.load('m3-portfolio-build', version)
  const runs = new PracticeRunRepository(join(root, 'data'))
  const run = buildRun(definition, workspace)
  await runs.save({ ...defaultPracticeWorkspaceRecord(), activeRun: run })
  const source = { async current() { return null } }
  const registry = new PracticeEvidenceAdapterRegistry([new CodexConfigurationEvidenceAdapter(source),
    new PlanningPackageEvidenceAdapter(source), new PortfolioPlanningEvidenceAdapter(), new PortfolioBuildEvidenceAdapter()])
  const progress = new ProgressRepository(join(root, 'data'))
  // Module 3 progress needs a real Module 2 receipt; the review only reads the saved GitHub repository.
  const learner = await progress.save({ currentLessonId: 'module-2', currentCourseLessonId: 'm2-portfolio-brief',
    checkpointId: 'm2-portfolio-planning', sceneId: 'module-2-portfolio-practice', sceneHistory: [], completedCheckpointIds: [],
    decisions: { portfolioGitHubRepository: 'an/portfolio' } })
  const executor = {
    async createTarget() { throw new Error('Must preserve the original task') }, async prepareTarget() {}, async openTarget() {},
    async validateExistingTarget() { return true }
  }
  const coordinator = new PracticeCoordinator(runs, definitions, executor, undefined, undefined, undefined, undefined, registry)
  const calls = { ai: 0, activity: 0 }
  let reviewCheck: ((root: string, repository: string | undefined) => Promise<ModuleThreeFinishCheckResult>) = checkModuleThreeFinish
  const service = new PracticeReviewService(definitions, runs, coordinator, progress,
    { async read() { calls.activity += 1; throw new Error('The app-checked finish must not read the Codex task') } },
    { async evaluate() { calls.ai += 1; throw new Error('The app-checked finish must not call AI') } },
    undefined, registry, undefined, (root, repository) => reviewCheck(root, repository))
  const check = () => checkModuleThreeFinish(workspace, 'an/portfolio')
  const finish = (checkNow: () => Promise<ModuleThreeFinishCheckResult> = check) => finishModuleThreePractice({
    check: checkNow,
    courseRunId: async () => learner.courseRunId,
    loadWorkspace: (identity) => coordinator.loadWorkspace(identity),
    approve: (request) => coordinator.approvePortfolioPackage(request),
    review: () => service.review()
  })
  return { workspace, definitions, definition, runs, coordinator, calls, finish, push,
    setReviewCheck: (next: typeof reviewCheck) => { reviewCheck = next } }
}

describe('Module 3 finish definition (3.0.0)', () => {
  it('has the two app checks and keeps 2.1.0 loadable for learners part-way through', async () => {
    const definitions = new PracticeDefinitionRepository(join(process.cwd(), '..', 'pilot-workspace/course/practices'))
    const current = await definitions.load('m3-portfolio-build', '3.0.0')
    expect(current.title).toBe('Hoàn thành portfolio')
    expect(current.checklist.map((step) => step.title)).toEqual(['Mọi thay đổi đã được commit', 'Commit mới nhất đã có trên GitHub'])
    expect(current.stages?.flatMap((stage) => stage.requiredArtifactPaths)).not.toContain('evidence/module-3/build-log.md')
    expect(current.completionDestination.sceneId).toBe('module-3-portfolio-mastery')
    expect((await definitions.load('m3-portfolio-build', '2.1.0')).criteria).toHaveLength(5)
  })

  it('reads the portfolio without the three Codex records', async () => {
    const f = await fixture()
    const evidence = await new PortfolioBuildEvidenceAdapter().collect({ definition: f.definition, runId: 'run-build-v2', generation: 1,
      workspaceRoot: f.workspace, task: { threadId: 'thread-original-planning', workspaceRoot: f.workspace } })
    expect(evidence.portfolioBuild?.issues).toEqual([])
    expect(evidence.portfolioBuild?.artifacts.some((artifact) => artifact.path.startsWith('evidence/'))).toBe(false)
    expect(portfolioPackageIsReady({ ...(await f.runs.load()).activeRun!, evidence })).toBe(true)
  })

  it('moves a learner part-way through 2.1.0 to 3.0.0 in the same Codex task', async () => {
    const f = await fixture({ version: '2.1.0', records: true })
    const view = await f.coordinator.loadWorkspace({ practiceId: 'm3-portfolio-build', practiceVersion: '3.0.0' })
    const active = (await f.runs.load()).activeRun!
    expect(active.practiceVersion).toBe('3.0.0')
    expect(active.binding.threadId).toBe('thread-original-planning')
    expect(view.activePractice?.practiceVersion).toBe('3.0.0')
  })
})

describe('finishModuleThreePractice', () => {
  it('passes without AI or the Codex task, and saves the completion Module 4 needs', async () => {
    const f = await fixture()
    const result = await f.finish()
    expect(result.check).toEqual({ status: 'passed', repository: 'an/portfolio' })
    expect(result.workspace?.review?.status).toBe('passed')
    const active = (await f.runs.load()).activeRun!
    expect(active.packageApproval).toBeDefined()
    expect(active.completion).toMatchObject({ practiceVersion: '3.0.0', checkpointId: 'm3-portfolio-build',
      destination: { sceneId: 'module-3-portfolio-mastery' } })
    expect(active.completion?.submissionDigest).toMatch(/^[a-f0-9]{64}$/)
    expect(active.packageApproval?.artifactDigests['application/source']).toMatch(/^[a-f0-9]{64}$/)
    expect(f.calls).toEqual({ ai: 0, activity: 0 })
  })

  it('leaves the run in the state completeModuleThree checks before handing off to Module 4', async () => {
    const f = await fixture()
    await f.finish()
    const run = (await f.runs.load()).activeRun!
    // completeModuleThree rebuilds the envelope without task activity and compares it with the saved pass.
    const envelope = buildPracticeReviewEnvelope({ definition: f.definition, run, activity: null, generatedAt: new Date().toISOString() })
    expect(envelope.portfolioPackage?.ready).toBe(true)
    expect(envelope.portfolioPackage?.evidenceDigest).toBe(run.completion?.submissionDigest)
    expect(currentPortfolioPackageApproval(run)).not.toBeNull()
  })

  it('saves nothing when changes are not committed', async () => {
    const f = await fixture()
    await writeFile(join(f.workspace, 'about.html'), '<p>About</p>\n')
    expect(await f.finish()).toEqual({ check: { status: 'uncommitted', files: ['about.html'], total: 1 } })
    const active = (await f.runs.load()).activeRun!
    expect(active.packageApproval).toBeUndefined()
    expect(active.reviewStatus).toBe('not-reviewed')
  })

  it('saves nothing when the latest commit was not pushed', async () => {
    const f = await fixture()
    await writeFile(join(f.workspace, 'about.html'), '<p>About</p>\n')
    git(f.workspace, 'add', 'about.html')
    git(f.workspace, 'commit', '--quiet', '-m', 'About')
    expect(await f.finish()).toEqual({ check: { status: 'not-pushed', repository: 'an/portfolio' } })
    expect((await f.runs.load()).activeRun!.completion).toBeUndefined()
  })

  it('does not pass when the folder changes between the click and the review', async () => {
    const f = await fixture()
    f.setReviewCheck(async () => ({ status: 'uncommitted', files: ['about.html'], total: 1 }))
    let calls = 0
    const result = await f.finish(async () => (++calls === 1 ? { status: 'passed', repository: 'an/portfolio' } : { status: 'uncommitted', files: ['about.html'], total: 1 }))
    expect(result.check).toEqual({ status: 'uncommitted', files: ['about.html'], total: 1 })
    expect(result.workspace?.review?.status).toBe('needs-work')
    expect((await f.runs.load()).activeRun!.completion).toBeUndefined()
    const saved = (await f.runs.load()).activeRun!.reviewResult!
    expect(saved.summary).toBe(moduleThreeFinishMessages.uncommitted)
    expect(saved.criteria.map((criterion) => criterion.status)).toEqual(['unsatisfied', 'unverifiable'])
  })

  it('returns the saved pass again without re-approving', async () => {
    const f = await fixture()
    await f.finish()
    const approvedAt = (await f.runs.load()).activeRun!.packageApproval?.recordedAt
    const again = await f.finish()
    expect(again.workspace?.review?.status).toBe('passed')
    expect((await f.runs.load()).activeRun!.packageApproval?.recordedAt).toBe(approvedAt)
  })

  it('reports an unreadable folder as unavailable', async () => {
    const f = await fixture()
    expect(await f.finish(async () => ({ status: 'unavailable' }))).toEqual({ check: { status: 'unavailable' } })
  })
})

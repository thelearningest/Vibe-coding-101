import type { ModuleThreeFinishCheckResult } from '../../../../shared/contracts'

export type FinishMark = 'idle' | 'pass' | 'fail'

/**
 * Marks for the two Module 3 finish checks: [everything committed, latest commit on GitHub].
 * The app stops at the first failure, so a check it never reached stays empty.
 */
export function finishCheckMarks(status: ModuleThreeFinishCheckResult['status'] | undefined): [FinishMark, FinishMark] {
  switch (status) {
    case 'passed': return ['pass', 'pass']
    case 'uncommitted': return ['fail', 'idle']
    case 'missing-repository': return ['pass', 'idle']
    case 'not-pushed':
    case 'no-remote':
    case 'different-repository': return ['pass', 'fail']
    default: return ['idle', 'idle']
  }
}

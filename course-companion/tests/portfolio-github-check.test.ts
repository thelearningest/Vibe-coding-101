import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { checkModuleThreeFinish, checkPortfolioGitHubRepository, parseGitHubRepository, uncommittedPaths } from '../electron/main/portfolio-github-check'
import { portfolioPackageArtifactPaths } from '../shared/contracts'

const roots: string[] = []
afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

function git(root: string, ...args: string[]) {
  return execFileSync('git', args, {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.invalid',
      GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.invalid' }
  })
}

async function portfolio({ commit = true, remote }: { commit?: boolean; remote?: string } = {}) {
  const root = await mkdtemp(join(tmpdir(), 'portfolio-github-check-'))
  roots.push(root)
  git(root, 'init', '--quiet', '--initial-branch=main')
  if (commit) {
    await writeFile(join(root, 'index.html'), '<h1>Portfolio</h1>\n')
    git(root, 'add', 'index.html')
    git(root, 'commit', '--quiet', '-m', 'First version')
  }
  if (remote) git(root, 'remote', 'add', 'origin', remote)
  return root
}

/** A successful push leaves the pushed commit on the remote-tracking branch. */
const recordPush = (root: string) => git(root, 'update-ref', 'refs/remotes/origin/main', 'HEAD')

describe('parseGitHubRepository', () => {
  it.each([
    ['https://github.com/thelearningest/your-portfolio-name.git', 'thelearningest/your-portfolio-name'],
    ['https://github.com/an-nguyen/portfolio', 'an-nguyen/portfolio'],
    ['  github.com/an/portfolio/  ', 'an/portfolio'],
    ['http://www.github.com/an/my.portfolio', 'an/my.portfolio'],
    ['https://github.com/an/portfolio/tree/main?tab=readme', 'an/portfolio'],
    ['git@github.com:an/portfolio.git', 'an/portfolio'],
    ['ssh://git@github.com/an/portfolio.git', 'an/portfolio']
  ])('reads %s', (link, repository) => {
    expect(parseGitHubRepository(link)).toBe(repository)
  })

  it.each([
    'portfolio', 'https://gitlab.com/an/portfolio', 'https://github.com/an', 'https://github.com/',
    'https://notgithub.com/an/portfolio', 'https://github.com.evil.example/an/portfolio', ''
  ])('rejects %s', (link) => {
    expect(parseGitHubRepository(link)).toBeNull()
  })
})

describe('checkPortfolioGitHubRepository', () => {
  it('passes when the pasted repository is linked and the latest commit was pushed', async () => {
    const root = await portfolio({ remote: 'https://github.com/an/portfolio.git' })
    recordPush(root)
    await expect(checkPortfolioGitHubRepository(root, 'https://github.com/An/Portfolio'))
      .resolves.toEqual({ status: 'passed', repository: 'an/portfolio' })
  })

  it('rejects text that is not a GitHub repository link before reading the folder', async () => {
    await expect(checkPortfolioGitHubRepository('/does/not/exist', 'my portfolio'))
      .resolves.toEqual({ status: 'invalid-link' })
  })

  it('reports a folder that was never linked to GitHub', async () => {
    const root = await portfolio()
    await expect(checkPortfolioGitHubRepository(root, 'https://github.com/an/portfolio'))
      .resolves.toEqual({ status: 'no-remote' })
  })

  it('names the linked repository when the pasted link is a different one', async () => {
    const root = await portfolio({ remote: 'git@github.com:an/portfolio.git' })
    recordPush(root)
    await expect(checkPortfolioGitHubRepository(root, 'https://github.com/an/other-repo'))
      .resolves.toEqual({ status: 'different-repository', repository: 'an/portfolio' })
  })

  it('reports a linked repository that does not have the latest commit yet', async () => {
    const root = await portfolio({ remote: 'https://github.com/an/portfolio.git' })
    recordPush(root)
    await writeFile(join(root, 'about.html'), '<p>About</p>\n')
    git(root, 'add', 'about.html')
    git(root, 'commit', '--quiet', '-m', 'Add about page')
    await expect(checkPortfolioGitHubRepository(root, 'https://github.com/an/portfolio'))
      .resolves.toEqual({ status: 'not-pushed', repository: 'an/portfolio' })
  })

  it('reports a linked repository with nothing committed yet as not pushed', async () => {
    const root = await portfolio({ commit: false, remote: 'https://github.com/an/portfolio.git' })
    await expect(checkPortfolioGitHubRepository(root, 'https://github.com/an/portfolio'))
      .resolves.toEqual({ status: 'not-pushed', repository: 'an/portfolio' })
  })

  it('reports the folder as unavailable when Git cannot read it', async () => {
    const root = await mkdtemp(join(tmpdir(), 'portfolio-github-check-missing-'))
    roots.push(root)
    await expect(checkPortfolioGitHubRepository(root, 'https://github.com/an/portfolio', async () => {
      throw new Error('not a git repository')
    })).resolves.toEqual({ status: 'unavailable' })
  })
})

describe('checkModuleThreeFinish', () => {
  const linked = async () => {
    const root = await portfolio({ remote: 'https://github.com/an/portfolio.git' })
    recordPush(root)
    return root
  }

  it('passes when everything is committed and the latest commit is on the saved repository', async () => {
    const root = await linked()
    await expect(checkModuleThreeFinish(root, 'an/portfolio'))
      .resolves.toEqual({ status: 'passed', repository: 'an/portfolio' })
  })

  it('reports a new file that was never committed', async () => {
    const root = await linked()
    await writeFile(join(root, 'about.html'), '<p>About</p>\n')
    await expect(checkModuleThreeFinish(root, 'an/portfolio')).resolves.toEqual({ status: 'uncommitted', files: ['about.html'], total: 1 })
  })

  it('reports a committed file that was changed again', async () => {
    const root = await linked()
    await writeFile(join(root, 'index.html'), '<h1>Portfolio v2</h1>\n')
    await expect(checkModuleThreeFinish(root, 'an/portfolio')).resolves.toEqual({ status: 'uncommitted', files: ['index.html'], total: 1 })
  })

  it('allows the course files and only the screenshots recorded in Module 2', async () => {
    const root = await linked()
    await mkdir(join(root, 'planning/reference/screenshots'), { recursive: true })
    const reviewedImage = 'planning/reference/screenshots/ảnh tham chiếu.webp'
    const unreviewedImage = 'planning/reference/screenshots/ảnh khác.webp'
    for (const path of ['AGENTS.md', ...portfolioPackageArtifactPaths, reviewedImage]) {
      await writeFile(join(root, path), 'Local course file\n')
    }
    await expect(checkModuleThreeFinish(root, 'an/portfolio', { reviewedArtifactPaths: [reviewedImage] }))
      .resolves.toEqual({ status: 'passed', repository: 'an/portfolio' })
    await expect(checkModuleThreeFinish(root, 'an/portfolio'))
      .resolves.toEqual({ status: 'uncommitted', files: [reviewedImage], total: 1 })

    await writeFile(join(root, unreviewedImage), 'Unreviewed local file\n')
    await writeFile(join(root, 'planning/extra.ts'), 'export {}\n')
    const result = await checkModuleThreeFinish(root, 'an/portfolio', {
      reviewedArtifactPaths: [reviewedImage, 'planning/extra.ts']
    })
    expect(result.status).toBe('uncommitted')
    expect(result.status === 'uncommitted' && result.files).toEqual(expect.arrayContaining([unreviewedImage, 'planning/extra.ts']))
    expect(result).toMatchObject({ total: 2 })
  })

  it('requires staged and modified course files to be resolved', async () => {
    const root = await linked()
    await writeFile(join(root, 'AGENTS.md'), 'Instructions\n')
    git(root, 'add', 'AGENTS.md')
    await expect(checkModuleThreeFinish(root, 'an/portfolio'))
      .resolves.toEqual({ status: 'uncommitted', files: ['AGENTS.md'], total: 1 })
    git(root, 'commit', '--quiet', '-m', 'Track instructions')
    recordPush(root)
    await writeFile(join(root, 'AGENTS.md'), 'Edited instructions\n')
    await expect(checkModuleThreeFinish(root, 'an/portfolio'))
      .resolves.toEqual({ status: 'uncommitted', files: ['AGENTS.md'], total: 1 })
  })

  it('does not count files ignored by .gitignore', async () => {
    const root = await portfolio({ remote: 'https://github.com/an/portfolio.git' })
    await writeFile(join(root, '.gitignore'), 'node_modules/\ndist/\n')
    git(root, 'add', '.gitignore')
    git(root, 'commit', '--quiet', '-m', 'Ignore build output')
    recordPush(root)
    await mkdir(join(root, 'node_modules', 'react'), { recursive: true })
    await writeFile(join(root, 'node_modules', 'react', 'index.js'), 'export {}\n')
    await mkdir(join(root, 'dist'))
    await writeFile(join(root, 'dist', 'index.html'), '<h1>Built</h1>\n')
    await expect(checkModuleThreeFinish(root, 'an/portfolio'))
      .resolves.toEqual({ status: 'passed', repository: 'an/portfolio' })
  })

  it('reports a clean folder whose latest commit was not pushed', async () => {
    const root = await linked()
    await writeFile(join(root, 'about.html'), '<p>About</p>\n')
    git(root, 'add', 'about.html')
    git(root, 'commit', '--quiet', '-m', 'Add about page')
    await writeFile(join(root, 'AGENTS.md'), 'Local portfolio instructions\n')
    await expect(checkModuleThreeFinish(root, 'an/portfolio'))
      .resolves.toEqual({ status: 'not-pushed', repository: 'an/portfolio' })
  })

  it('reports a folder that is now linked to a different repository', async () => {
    const root = await linked()
    await expect(checkModuleThreeFinish(root, 'an/other-repo'))
      .resolves.toEqual({ status: 'different-repository', repository: 'an/portfolio' })
  })

  it('checks uncommitted changes before the push', async () => {
    const root = await portfolio()
    await writeFile(join(root, 'about.html'), '<p>About</p>\n')
    await expect(checkModuleThreeFinish(root, 'an/portfolio')).resolves.toEqual({ status: 'uncommitted', files: ['about.html'], total: 1 })
  })

  it('reports the folder as unavailable when no repository was saved or saved data is unusable', async () => {
    const root = await linked()
    await expect(checkModuleThreeFinish(root, undefined)).resolves.toEqual({ status: 'unavailable' })
    await expect(checkModuleThreeFinish(root, 'not a repository')).resolves.toEqual({ status: 'unavailable' })
  })

  it('reports the folder as unavailable when Git cannot read it', async () => {
    await expect(checkModuleThreeFinish('/does/not/exist', 'an/portfolio', { git: async () => {
      throw new Error('not a git repository')
    } })).resolves.toEqual({ status: 'unavailable' })
  })
})

describe('uncommitted file list', () => {
  it('lists at most five paths, keeps their spelling, and counts the rest', async () => {
    const root = await portfolio({ remote: 'https://github.com/an/portfolio.git' })
    recordPush(root)
    for (const name of ['ảnh thử.png', 'b.log', 'c.tmp', 'd.tmp', 'e.tmp', 'f.tmp']) await writeFile(join(root, name), 'x\n')
    await mkdir(join(root, 'screenshots'))
    await writeFile(join(root, 'screenshots', 'one.png'), 'x\n')
    const result = await checkModuleThreeFinish(root, 'an/portfolio')
    expect(result).toMatchObject({ status: 'uncommitted', total: 7 })
    expect(result.status === 'uncommitted' && result.files).toHaveLength(5)
  })

  it('keeps a Vietnamese file name with spaces exactly as written', async () => {
    const root = await portfolio({ remote: 'https://github.com/an/portfolio.git' })
    recordPush(root)
    await writeFile(join(root, 'ảnh thử.png'), 'x\n')
    await expect(checkModuleThreeFinish(root, 'an/portfolio')).resolves.toEqual({ status: 'uncommitted', files: ['ảnh thử.png'], total: 1 })
  })

  it('reads renames once, by their new path', () => {
    expect(uncommittedPaths('R  new.html\0old.html\0?? notes.md\0 M index.html\0')).toEqual(['new.html', 'notes.md', 'index.html'])
    expect(uncommittedPaths('')).toEqual([])
  })
})

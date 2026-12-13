// The rules as commitlint runs them: loaded through the presets, against a real repository.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import lint from '@commitlint/lint';
import load from '@commitlint/load';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { changedFiles, isFirstCommit } from '../src/index.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
let repo = '';
let first = '';
const cwd = process.cwd();

/** @param {string[]} args */
const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' });

/** @param {string} path @param {string} [content] */
const write = (path, content = 'content\n') => {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), content);
};

/**
 * The errors commitlint finds in a message, by rule name.
 *
 * @param {string} message
 * @param {any} config A commitlint configuration.
 */
const errors = async (message, config) => {
  const loaded = await load(config, { cwd: repo });
  const report = await lint(message, loaded.rules, {
    plugins: loaded.plugins,
    parserOpts: /** @type {any} */ (loaded.parserPreset)?.parserOpts,
  });

  return report.errors.map((error) => error.name);
};

beforeAll(() => {
  repo = mkdtempSync(join(tmpdir(), 'copyedit-'));
  git('init', '-q');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  git('config', 'commit.gpgsign', 'false');
  write('README.md');
  write('app/Models/Post.php');
  git('add', '.');
  git('commit', '-q', '-m', 'initial commit');
  first = git('rev-parse', 'HEAD').trim();
  process.chdir(repo);
});

afterEach(() => {
  git('reset', '-q', '--hard', first);
  git('clean', '-qfd');
  delete process.env.COMMIT_FILES;
  delete process.env.COMMIT_REF;
});

/** A commit that changes the model and adds notes, made on top of the first. */
const commitWork = () => {
  write('app/Models/Post.php', 'changed\n');
  write('notes.txt');
  git('add', '.');
  git('commit', '-q', '-m', 'work');
};

afterAll(() => {
  process.chdir(cwd);
  rmSync(repo, { recursive: true, force: true });
});

describe('changedFiles', () => {
  it('reads the staged files first', () => {
    write('README.md', 'changed\n');
    write('app/Models/Post.php', 'changed\n');
    git('add', 'README.md');

    expect(changedFiles(repo).map((file) => file.path)).toEqual(['README.md']);
  });

  it('reads COMMIT_FILES, then the working tree, before anything is staged', () => {
    write('README.md', 'changed\n');
    write('notes.txt');

    expect(changedFiles(repo).map((file) => file.path)).toEqual(['README.md', 'notes.txt']);
    expect(changedFiles(repo).find((file) => file.path === 'notes.txt')?.diff).toBe('+new file');

    process.env.COMMIT_FILES = 'README.md';
    expect(changedFiles(repo).map((file) => file.path)).toEqual(['README.md']);
  });

  it('reads the commit named in COMMIT_REF before anything else', () => {
    commitWork();
    write('README.md', 'staged\n');
    git('add', 'README.md');
    process.env.COMMIT_FILES = 'README.md';
    process.env.COMMIT_REF = 'HEAD';

    const files = changedFiles(repo);

    expect(files.map((file) => file.path)).toEqual(['app/Models/Post.php', 'notes.txt']);
    expect(files[0]?.diff).toContain('+changed');
  });

  it('refuses a COMMIT_REF that names no commit', () => {
    process.env.COMMIT_REF = 'no-such-commit';

    expect(() => changedFiles(repo)).toThrow('COMMIT_REF names no commit: no-such-commit');
  });

  it('finds nothing outside a repository', () => {
    expect(changedFiles(tmpdir())).toEqual([]);
  });
});

describe('isFirstCommit', () => {
  it('tells a repository without commits from one with them, and from no repository', () => {
    const fresh = mkdtempSync(join(tmpdir(), 'copyedit-fresh-'));

    try {
      execFileSync('git', ['init', '-q'], { cwd: fresh });

      expect(isFirstCommit(fresh)).toBe(true);
      expect(isFirstCommit(repo)).toBe(false);
      expect(isFirstCommit(tmpdir())).toBe(false);

      commitWork();
      process.env.COMMIT_REF = first;
      expect(isFirstCommit(repo)).toBe(true);
      process.env.COMMIT_REF = 'HEAD';
      expect(isFirstCommit(repo)).toBe(false);
    } finally {
      rmSync(fresh, { recursive: true, force: true });
    }
  });
});

describe('the presets', () => {
  const config = { extends: [join(root, 'src/config.js')] };
  const strict = { extends: [join(root, 'src/config-strict.js')] };

  it('pass any type for the first commit, which adds everything', async () => {
    const fresh = mkdtempSync(join(tmpdir(), 'copyedit-fresh-'));

    try {
      execFileSync('git', ['init', '-q'], { cwd: fresh });
      mkdirSync(join(fresh, 'app'));
      writeFileSync(join(fresh, 'app/Post.php'), 'content\n');
      execFileSync('git', ['add', '.'], { cwd: fresh });
      process.chdir(fresh);

      expect(await errors('chore: initial commit', config)).toEqual([]);
      expect(await errors('docs: initial commit', config)).toEqual([]);
    } finally {
      process.chdir(repo);
      rmSync(fresh, { recursive: true, force: true });
    }
  });

  it('pass a message that keeps every rule', async () => {
    write('app/Models/Post.php', 'changed\n');
    git('add', '.');

    expect(await errors('fix: keep `Post::query` on PostgreSQL', config)).toEqual([]);
    expect(await errors('fix: keep `Post::query` on PostgreSQL', strict)).toEqual([]);
  });

  it('report each rule by its name', async () => {
    write('README.md', 'changed\n');
    git('add', '.');

    expect(await errors('feat: add page', config)).toEqual(['type-fits-files']);
    expect(await errors('docs: the readme', config)).toEqual(
      expect.arrayContaining(['subject-starts-with-verb', 'subject-no-articles']),
    );
    expect(await errors('docs: update postgres notes', config)).toEqual(['names-spelled-by-makers']);
    expect(await errors('docs: explain README.md', config)).toEqual(['code-in-backticks']);
    expect(await errors('docs: sync with upstream', config)).toEqual(
      expect.arrayContaining(['subject-starts-with-verb', 'no-change-origin']),
    );
    expect(await errors('docs!: update notes', config)).toEqual(['breaking-change-both']);
    expect(await errors('docs: update colour notes', config)).toEqual(['american-english']);
  });

  it('take options in the rule value', async () => {
    write('README.md', 'changed\n');
    git('add', '.');

    const options = {
      ...config,
      rules: {
        'subject-starts-with-verb': [2, 'always', { add: ['reword'] }],
        'type-fits-files': [2, 'always', { docs: ['**/*.txt'] }],
      },
    };

    expect(await errors('docs: reword notes', options)).toEqual(['type-fits-files']);
  });

  it('let a rule be turned off', async () => {
    expect(await errors('docs: the notes', { ...config, rules: { 'subject-no-articles': [0] } })).toEqual([
      'subject-starts-with-verb',
    ]);
  });

  it('keep the form of the message in the strict preset', async () => {
    expect(await errors('docs(readme): update notes', strict)).toEqual(['scope-empty']);
    expect(await errors('docs: update notes on every single page of whole site', strict)).toEqual([
      'header-max-length',
    ]);
  });

  it('check unstaged work named in COMMIT_FILES', async () => {
    write('app/Models/Post.php', 'changed\n');
    process.env.COMMIT_FILES = 'app/Models/Post.php';

    expect(await errors('docs: update notes', config)).toEqual(['type-fits-files']);
  });

  it('check a commit already made, named in COMMIT_REF', async () => {
    commitWork();
    process.env.COMMIT_REF = 'HEAD';

    expect(await errors('docs: update notes', config)).toEqual(['type-fits-files']);
    expect(await errors('feat: add notes to posts', config)).toEqual([]);

    process.env.COMMIT_REF = first;
    expect(await errors('docs: initial commit', config)).toEqual([]);
  });
});

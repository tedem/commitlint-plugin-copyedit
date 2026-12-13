import { execFileSync } from 'node:child_process';
import picomatch from 'picomatch';

/** @typedef {import('../types/index.js').Pattern} Pattern */
/** @typedef {import('../types/index.js').ChangedFile} ChangedFile */

/**
 * A test of whether a path matches a list of patterns: globs, where a leading `!` excludes,
 * and regular expressions.
 *
 * @param {Pattern[]} patterns
 * @returns {(path: string) => boolean}
 */
export function matcher(patterns) {
  /** @param {Pattern} pattern */
  const test = (pattern) =>
    pattern instanceof RegExp
      ? (/** @type {string} */ path) => pattern.test(path)
      : picomatch(pattern, { dot: true });
  const include = patterns.filter((pattern) => !(typeof pattern === 'string' && pattern.startsWith('!'))).map(test);
  const exclude = patterns
    .filter((pattern) => typeof pattern === 'string' && pattern.startsWith('!'))
    .map((pattern) => test(/** @type {string} */ (pattern).slice(1)));

  return (path) => include.some((match) => match(path)) && !exclude.some((match) => match(path));
}

/**
 * The commit named in `COMMIT_REF`, whose own files are judged instead of the staged ones: to
 * check the message of a commit already made. Throws when the name is not a commit, so a typo
 * does not pass unseen.
 *
 * @param {string} [cwd] The repository; the current directory by default.
 * @returns {string | null} The commit's full hash, or null when `COMMIT_REF` is not set.
 */
export function commitRef(cwd) {
  const ref = (process.env.COMMIT_REF ?? '').trim();

  if (ref === '') {
    return null;
  }

  try {
    return execFileSync('git', ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    throw new Error(`COMMIT_REF names no commit: ${ref}`);
  }
}

/**
 * Whether the commit is the repository's first: inside a repository that has no commit yet, or,
 * with `COMMIT_REF`, a commit without a parent. The first commit adds everything, so no type
 * fits its files.
 *
 * @param {string} [cwd] The repository; the current directory by default.
 * @returns {boolean}
 */
export function isFirstCommit(cwd) {
  /** @param {string[]} args */
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

  try {
    git('rev-parse', '--git-dir');
  } catch {
    return false;
  }

  const ref = commitRef(cwd);

  if (ref !== null) {
    try {
      git('rev-parse', '--verify', '--quiet', `${ref}^`);

      return false;
    } catch {
      return true;
    }
  }

  try {
    git('rev-parse', '--verify', '--quiet', 'HEAD');

    return false;
  } catch {
    return true;
  }
}

/**
 * The files the commit changes, with their diffs: those of the commit named in `COMMIT_REF`;
 * else those staged, or, before anything is staged, those named in `COMMIT_FILES`
 * (space-separated) or every change in the working tree.
 *
 * @param {string} [cwd] The repository; the current directory by default.
 * @returns {ChangedFile[]}
 */
export function changedFiles(cwd) {
  const ref = commitRef(cwd);

  /** @param {string[]} args */
  const git = (...args) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  /** @param {string} output */
  const lines = (output) => output.split('\n').filter(Boolean);

  try {
    if (ref !== null) {
      // A merge is judged by what it brings to its first parent; a rename as a deleted and an
      // added file, so both paths are judged.
      /** @param {string[]} args */
      const show = (...args) => git('show', '--format=', '--no-renames', '--diff-merges=first-parent', ...args);

      return lines(show('--name-only', ref)).map((path) => ({ path, diff: show(ref, '--', path) }));
    }

    const staged = lines(git('diff', '--cached', '--name-only'));

    if (staged.length > 0) {
      return staged.map((path) => ({ path, diff: git('diff', '--cached', '--', path) }));
    }

    const untracked = new Set(lines(git('ls-files', '--others', '--exclude-standard')));
    const named = (process.env.COMMIT_FILES ?? '').split(/\s+/).filter(Boolean);
    const paths = named.length > 0 ? named : [...lines(git('diff', 'HEAD', '--name-only')), ...untracked];

    // A new file is all new lines: never only comments.
    return paths.map((path) => ({ path, diff: untracked.has(path) ? '+new file' : git('diff', 'HEAD', '--', path) }));
  } catch {
    // Outside a repository, or before its first commit: nothing to compare with.
    return [];
  }
}

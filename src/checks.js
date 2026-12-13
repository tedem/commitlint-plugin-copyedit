// The checks behind each rule, as plain functions: each says what is wrong, or null.
import * as defaults from './defaults.js';
import { matcher } from './files.js';

/** @typedef {import('../types/index.js').ChangedFile} ChangedFile */
/** @typedef {import('../types/index.js').FileKind} FileKind */
/** @typedef {import('../types/index.js').Pattern} Pattern */

/**
 * A list built from its defaults and a rule's options: replaced, then added to and taken from.
 *
 * @template T
 * @param {T[]} fallback
 * @param {T[] | undefined} replace
 * @param {T[] | undefined} [add]
 * @param {T[] | undefined} [remove]
 * @returns {T[]}
 */
const list = (fallback, replace, add = [], remove = []) =>
  [...(replace ?? fallback), ...add].filter((item) => !remove.includes(item));

/** @param {string} text */
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * A message without the text in backticks: code, which the prose rules do not check.
 *
 * @param {string} text
 */
export const prose = (text) => text.replace(/`[^`]*`/g, '');

/**
 * Why the type does not fit the files the commit changes, or null when it does.
 *
 * @param {string} type The commit's type.
 * @param {ChangedFile[]} files The changed files and their diffs.
 * @param {import('../types/index.js').TypeFitsFilesOptions} [options]
 * @returns {string | null}
 */
export function typeProblem(type, files, options = {}) {
  if (files.length === 0) {
    return null;
  }

  /** @param {FileKind} kind */
  const kind = (kind) => {
    const patterns = options[kind];

    return patterns === false ? null : matcher([...(patterns ?? defaults.FILES[kind]), ...(options.add?.[kind] ?? [])]);
  };
  const app = kind('app');
  const tests = kind('tests');
  const docs = kind('docs');
  const build = kind('build');
  const ci = kind('ci');
  const server = kind('server');
  const comment = options.comment ?? defaults.COMMENT;

  /**
   * @param {string} diff The file's diff: it changes lines, and every one is a comment, or blank.
   *   An empty diff shows nothing, so it is not taken for comments: a file named in
   *   `COMMIT_FILES` that has no change in the working tree, or a renamed file.
   */
  const onlyComments = (diff) => {
    const changed = diff.split('\n').filter((line) => /^[+-]/.test(line) && !/^(\+\+\+|---) /.test(line));

    return changed.length > 0 && changed.every((line) => comment.test(line.slice(1).trim()));
  };

  const paths = files.map((file) => file.path);
  /** @param {(path: string) => boolean} allowed */
  const outside = (allowed) => paths.filter((path) => !allowed(path));
  /** @param {string[]} found */
  const named = (found) => found.slice(0, 3).join(', ') + (found.length > 3 ? ', …' : '');
  /** @param {string[]} found @param {string} why */
  const say = (found, why) => (found.length === 0 ? null : `${type} ${why}: ${named(found)}`);
  /** @param {((path: string) => boolean) | null} test */
  const any = (test) => (test === null ? () => false : test);

  switch (type) {
    case 'docs':
      return docs === null
        ? null
        : say(
            files.filter((file) => !docs(file.path) && !onlyComments(file.diff)).map((file) => file.path),
            'is documentation only (Markdown, comments), but changes',
          );
    case 'test':
      return tests === null ? null : say(outside(tests), 'is tests only, but changes');
    case 'build':
      return build === null ? null : say(outside(build), 'is dependencies and build tooling only, but changes');
    case 'ci':
      return ci === null ? null : say(outside(ci), 'is deploy files and automation only, but changes');
    case 'chore':
      return say(
        paths.filter((path) => any(app)(path) || any(tests)(path)),
        "touches neither the app's code nor its tests, but changes",
      );
    // What the app does: its code, or the server it runs on. A server limit that was wrong is a
    // fix: the type follows the effect, not the file.
    case 'feat':
    case 'fix':
    case 'perf':
      return app === null && server === null
        ? null
        : paths.some((path) => any(app)(path) || any(server)(path))
          ? null
          : `${type} changes what the app does, but this changes neither its code nor its server: use docs, test, build, ci or chore`;
    case 'refactor':
      return app === null && tests === null
        ? null
        : paths.some((path) => any(app)(path) || any(tests)(path))
          ? null
          : "refactor changes the app's code or tests, but this changes neither: use docs, build, ci or chore";
    default:
      return null;
  }
}

/**
 * Why the subject does not start with a verb in the imperative, or null when it does.
 *
 * @param {string} subject
 * @param {import('../types/index.js').SubjectStartsWithVerbOptions} [options]
 * @returns {string | null}
 */
export function verbProblem(subject, options = {}) {
  if ((options.subjects ?? defaults.SUBJECTS).includes(subject)) {
    return null;
  }

  const verbs = new Set(list(defaults.VERBS, options.verbs, options.add, options.remove));
  const first = subject.split(/\s+/)[0] ?? '';

  return verbs.has(first)
    ? null
    : `start with a verb in the imperative ("add", "fix", "show"), not "${first}"; a verb missing from the list is added with the rule's "add" option`;
}

/**
 * Why a product or tool name is spelled differently from its maker, or null.
 *
 * @param {string} text Header and body.
 * @param {import('../types/index.js').NamesSpelledByMakersOptions} [options]
 * @returns {string | null}
 */
export function nameProblem(text, options = {}) {
  const names = list(defaults.NAMES, options.names, options.add, options.remove);
  const spelling = new Map(names.map((name) => [name.toLowerCase(), name]));
  const aliases = new Map(
    Object.entries(options.aliases ?? defaults.ALIASES).map(([alias, name]) => [alias.toLowerCase(), name]),
  );
  const known = (/** @type {string} */ part) => spelling.has(part.toLowerCase()) || aliases.has(part.toLowerCase());
  // A slash-joined name with a part not on the list (`shadcn/ui`, `laravel/fortify`) is one
  // name, spelled the way its own maker spells it; a pair of known names (`HTML/CSS`) is not.
  const words =
    prose(text)
      .replace(/[\w+-]+(?:\/[\w+-]+)+/g, (compound) =>
        compound.split('/').every((part) => known(part)) ? compound.replaceAll('/', ' ') : ' ',
      )
      .match(/\b[\w+]+\b/g) ?? [];

  for (const word of words) {
    const name = spelling.get(word.toLowerCase()) ?? aliases.get(word.toLowerCase());

    if (name !== undefined && word !== name) {
      return `write "${name}", not "${word}": names keep their makers' spelling`;
    }
  }

  return null;
}

/**
 * Why a piece of code is not in backticks, or null.
 *
 * @param {string} subject The subject alone: the type before it is not code.
 * @param {string} body
 * @param {import('../types/index.js').CodeInBackticksOptions} [options]
 * @returns {string | null}
 */
export function codeProblem(subject, body, options = {}) {
  const extensions = (options.extensions ?? defaults.EXTENSIONS).map(escape);
  const dotfiles = (options.dotfiles ?? defaults.DOTFILES).map(escape);
  const patterns = [
    ...(extensions.length > 0
      ? [new RegExp(`(^|[\\s(])\\.?[\\w-]+(\\.[\\w-]+)*\\.(${extensions.join('|')})\\b`)]
      : []),
    ...(dotfiles.length > 0 ? [new RegExp(`(^|[\\s(])\\.(${dotfiles.join('|')})\\b`)] : []),
    ...(options.patterns ?? defaults.CODE),
    ...(options.add ?? []),
  ];

  for (const text of [subject, body]) {
    const plain = prose(text);

    for (const pattern of patterns) {
      const found = plain.match(pattern);

      if (found) {
        return `put code in backticks: "${found[0].trim()}"`;
      }
    }
  }

  return null;
}

/**
 * Why the message names where the change came from instead of what it does, or null.
 *
 * @param {string} text Header and body.
 * @param {import('../types/index.js').NoChangeOriginOptions} [options]
 * @returns {string | null}
 */
export function originProblem(text, options = {}) {
  const plain = prose(text);
  // A commit hash: seven or more hex digits, with a letter and a number among them.
  const hash =
    options.hashes === false ? null : plain.match(/\b(?=[0-9a-f]*[a-f])(?=[0-9a-f]*[0-9])[0-9a-f]{7,40}\b/);
  const phrase = list(defaults.ORIGINS, options.phrases, options.add)
    .map((pattern) => plain.match(pattern instanceof RegExp ? pattern : new RegExp(`\\b${escape(pattern)}\\b`, 'i')))
    .find(Boolean);
  const found = hash?.[0] ?? phrase?.[0];

  return found === undefined
    ? null
    : `say what changed, not where it came from: "${found}" (describe the change as this project's own)`;
}

/**
 * Why the subject has an article in it, or null.
 *
 * @param {string} subject
 * @param {import('../types/index.js').SubjectNoArticlesOptions} [options]
 * @returns {string | null}
 */
export function articleProblem(subject, options = {}) {
  const articles = options.articles ?? defaults.ARTICLES;

  if (articles.length === 0) {
    return null;
  }

  const found = prose(subject).match(new RegExp(`\\b(${articles.map(escape).join('|')})\\b`, 'i'));

  return found ? `leave out articles (${articles.join(', ')}): "${found[0]}"` : null;
}

/**
 * Why the message has a British spelling in it, or null.
 *
 * @param {string} text Header and body.
 * @param {import('../types/index.js').AmericanEnglishOptions} [options]
 * @returns {string | null}
 */
export function britishProblem(text, options = {}) {
  const allowed = new Set((options.allow ?? []).map((word) => word.toLowerCase()));
  const plain = prose(text);

  for (const pattern of list(defaults.BRITISH, options.patterns, options.add)) {
    const global = new RegExp(pattern.source, pattern.flags.replace('g', '') + 'gi');

    for (const found of plain.matchAll(global)) {
      if (!allowed.has(found[0].toLowerCase())) {
        return `write American English: "${found[0]}" is British spelling (color, center, organize)`;
      }
    }
  }

  return null;
}

/**
 * Why a breaking change does not say so twice, with "!" in the header and a footer saying how
 * to move on, or null. The parser makes a note of "!" on its own, so the footer is looked for
 * in the text.
 *
 * @param {string} header
 * @param {string} raw The whole message.
 * @returns {string | null}
 */
export function breakingProblem(header, raw) {
  const bang = /^\w+(\([^)]*\))?!:/.test(header);
  const footer = /^BREAKING[ -]CHANGE: \S/m.test(raw.split('\n').slice(1).join('\n'));

  if (bang === footer) {
    return null;
  }

  return bang
    ? 'add a `BREAKING CHANGE:` footer saying what breaks and how to move on'
    : 'add "!" after the type of a breaking change';
}

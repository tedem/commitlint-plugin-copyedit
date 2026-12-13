// A commitlint plugin: rules for a house style that the message alone, or the message and the
// files it changes, can show. The README explains each rule and its options.
import {
  articleProblem,
  breakingProblem,
  britishProblem,
  codeProblem,
  nameProblem,
  originProblem,
  typeProblem,
  verbProblem,
} from './checks.js';
import { changedFiles, isFirstCommit } from './files.js';

export * from './checks.js';
export { changedFiles, commitRef, isFirstCommit, matcher } from './files.js';
export * as defaults from './defaults.js';

/** @typedef {import('../types/index.js').RuleOutcome} RuleOutcome */

/**
 * A rule's outcome from what its check found.
 *
 * @param {string | null} problem
 * @returns {RuleOutcome}
 */
const outcome = (problem) => [problem === null, problem ?? ''];

/**
 * Header and body: the text the prose rules read. The footer's `Token: value` lines are left
 * out, so a `Co-authored-by` name or a link in `Refs` is not judged as prose.
 *
 * @param {import('../types/index.js').Commit} commit
 */
const text = ({ header, body }) => `${header ?? ''}\n${body ?? ''}`;

/** @type {import('../types/index.js').Plugin['rules']} */
export const rules = {
  // The type follows what the change does, and so the files it changes. The first commit of a
  // repository adds everything, so its type is not judged.
  'type-fits-files': ({ type }, _when, options) =>
    outcome(type && !isFirstCommit() ? typeProblem(type, changedFiles(), options) : null),
  'subject-starts-with-verb': ({ subject }, _when, options) =>
    outcome(subject ? verbProblem(subject, options) : null),
  'names-spelled-by-makers': (commit, _when, options) => outcome(nameProblem(text(commit), options)),
  'code-in-backticks': ({ subject, body }, _when, options) =>
    outcome(codeProblem(subject ?? '', body ?? '', options)),
  'no-change-origin': (commit, _when, options) => outcome(originProblem(text(commit), options)),
  'breaking-change-both': ({ header, raw }) => outcome(breakingProblem(header ?? '', raw ?? '')),
  'subject-no-articles': ({ subject }, _when, options) => outcome(articleProblem(subject ?? '', options)),
  'american-english': (commit, _when, options) => outcome(britishProblem(text(commit), options)),
};

export default { rules };

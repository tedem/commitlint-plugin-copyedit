/** A glob (a leading `!` excludes) or a regular expression, matched against a path from the repository root. */
export type Pattern = string | RegExp;

/** The kinds of files `type-fits-files` tells apart. */
export type FileKind = 'app' | 'tests' | 'docs' | 'build' | 'ci' | 'server';

/** Where each kind of file lives. */
export type FilePatterns = Record<FileKind, Pattern[]>;

/** A file the commit changes, and its diff as `git diff` prints it. */
export interface ChangedFile {
  path: string;
  diff: string;
}

export interface TypeFitsFilesOptions extends Partial<Record<FileKind, Pattern[] | false>> {
  /** Patterns added to the defaults of each kind. */
  add?: Partial<Record<FileKind, Pattern[]>>;
  /** A changed line that is only a comment (or blank); such lines alone make a `docs` change to code. */
  comment?: RegExp;
}

export interface SubjectStartsWithVerbOptions {
  /** Replaces the default verbs. */
  verbs?: string[];
  /** Verbs added to the list. */
  add?: string[];
  /** Verbs taken out of the list. */
  remove?: string[];
  /** Whole subjects that pass without a verb. Default: `['initial commit']`. */
  subjects?: string[];
}

export interface NamesSpelledByMakersOptions {
  /** Replaces the default names. */
  names?: string[];
  /** Names added to the list. */
  add?: string[];
  /** Names taken out of the list. */
  remove?: string[];
  /** Other ways people write a name, and the name they mean. Default: `{ postgres: 'PostgreSQL' }`. */
  aliases?: Record<string, string>;
}

export interface CodeInBackticksOptions {
  /** Extensions that make a word a file name; `[]` stops looking for file names. */
  extensions?: string[];
  /** Files named by their extension alone (`env` for `.env`). */
  dotfiles?: string[];
  /** Replaces the other code patterns (commands, calls, static members, variables, flags). */
  patterns?: RegExp[];
  /** Patterns added to them. */
  add?: RegExp[];
}

export interface NoChangeOriginOptions {
  /** Replaces the default phrases; a string matches as whole words, ignoring case. */
  phrases?: Pattern[];
  /** Phrases added to the list. */
  add?: Pattern[];
  /** Whether commit hashes are rejected. Default: `true`. */
  hashes?: boolean;
}

export interface SubjectNoArticlesOptions {
  /** The words to leave out. Default: `['a', 'an', 'the']`. */
  articles?: string[];
}

export interface AmericanEnglishOptions {
  /** Replaces the default British spellings. */
  patterns?: RegExp[];
  /** Spellings added to them. */
  add?: RegExp[];
  /** Words that pass anyway, such as a product named with a British spelling. */
  allow?: string[];
}

/** The options of every rule, by rule name. */
export interface RuleOptions {
  'type-fits-files': TypeFitsFilesOptions;
  'subject-starts-with-verb': SubjectStartsWithVerbOptions;
  'names-spelled-by-makers': NamesSpelledByMakersOptions;
  'code-in-backticks': CodeInBackticksOptions;
  'no-change-origin': NoChangeOriginOptions;
  'breaking-change-both': undefined;
  'subject-no-articles': SubjectNoArticlesOptions;
  'american-english': AmericanEnglishOptions;
}

/** The parts of a parsed commit the rules read. */
export interface Commit {
  type?: string | null;
  header?: string | null;
  subject?: string | null;
  body?: string | null;
  raw?: string | null;
}

export type RuleOutcome = [boolean, string?];

export type Rule<O> = (commit: Commit, when?: 'always' | 'never', value?: O) => RuleOutcome;

export interface Plugin {
  rules: { [K in keyof RuleOptions]: Rule<RuleOptions[K]> };
}

declare const plugin: Plugin;
export default plugin;
export const rules: Plugin['rules'];

export function typeProblem(type: string, files: ChangedFile[], options?: TypeFitsFilesOptions): string | null;
export function verbProblem(subject: string, options?: SubjectStartsWithVerbOptions): string | null;
export function nameProblem(text: string, options?: NamesSpelledByMakersOptions): string | null;
export function codeProblem(subject: string, body: string, options?: CodeInBackticksOptions): string | null;
export function originProblem(text: string, options?: NoChangeOriginOptions): string | null;
export function articleProblem(subject: string, options?: SubjectNoArticlesOptions): string | null;
export function britishProblem(text: string, options?: AmericanEnglishOptions): string | null;
export function breakingProblem(header: string, raw: string): string | null;
export function changedFiles(cwd?: string): ChangedFile[];
export function commitRef(cwd?: string): string | null;
export function isFirstCommit(cwd?: string): boolean;
export function matcher(patterns: Pattern[]): (path: string) => boolean;
export function prose(text: string): string;

export * as defaults from './defaults.js';

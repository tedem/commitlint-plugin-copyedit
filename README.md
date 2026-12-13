# @tedem/commitlint-plugin-copyedit

![A commit message with four problems marked (a verb in the past tense, an article, a British spelling and a misspelled name) above the same message tidied, which passes](.github/assets/social-preview.png)

[commitlint](https://commitlint.js.org/) rules that keep commit messages tidy: the commit type fits the files the commit changes, the subject starts with a verb, names keep their makers' spelling, code sits in backticks, and the message says what changed rather than where it came from.

```text
✖   docs is documentation only (Markdown, comments), but changes: app/Models/Post.php [type-fits-files]
✖   start with a verb in the imperative ("add", "fix", "show"), not "added" [subject-starts-with-verb]
✖   write "PostgreSQL", not "postgres": names keep their makers' spelling [names-spelled-by-makers]
✖   put code in backticks: "robots.txt" [code-in-backticks]
```

The defaults fit a Laravel app; every list is an option, so the rules fit any other stack too ([Adapting to other stacks](#adapting-to-other-stacks)).

## Install

```bash
npm install --save-dev @commitlint/cli @commitlint/config-conventional @tedem/commitlint-plugin-copyedit
```

It needs Node.js 22.12 or newer and commitlint 19 or newer, and it is ESM only.

## Use

Turn every rule on with its defaults, over [`@commitlint/config-conventional`](https://www.npmjs.com/package/@commitlint/config-conventional):

```js
// commitlint.config.js
export default {
  extends: ['@tedem/commitlint-plugin-copyedit/config'],
};
```

Or take the whole house style, which also keeps the form of the message: no scope, a header of at most 50 characters, a blank line before body and footer, and a body wrapped at 72 characters.

```js
export default {
  extends: ['@tedem/commitlint-plugin-copyedit/config/strict'],
};
```

Or load the plugin and pick rules one by one:

```js
export default {
  extends: ['@commitlint/config-conventional'],
  plugins: ['@tedem/copyedit'], // short for @tedem/commitlint-plugin-copyedit
  rules: {
    'type-fits-files': [2, 'always'],
    'subject-starts-with-verb': [2, 'always', { add: ['deprecate'] }],
  },
};
```

Options go in the third value of a rule, and a rule is turned off with `[0]`. The rules read `always` only; `never` is treated the same way.

To check each commit as it is written, run commitlint from a Git hook, for example with [husky](https://typicode.github.io/husky/):

```bash
npx husky init
echo 'npx --no -- commitlint --edit "$1"' > .husky/commit-msg
```

## Rules

| Rule                                                  | Checks                                                                 |
| ----------------------------------------------------- | ---------------------------------------------------------------------- |
| [`type-fits-files`](#type-fits-files)                 | The type fits the files the commit changes                             |
| [`subject-starts-with-verb`](#subject-starts-with-verb) | The subject starts with a verb in the imperative                     |
| [`names-spelled-by-makers`](#names-spelled-by-makers) | Products and tools are written the way their makers write them         |
| [`code-in-backticks`](#code-in-backticks)             | File names, commands, calls, variables and flags are in backticks      |
| [`no-change-origin`](#no-change-origin)               | No commit hashes, "sync with", "from upstream" or "cherry-pick"        |
| [`breaking-change-both`](#breaking-change-both)       | A breaking change has both `!` and a `BREAKING CHANGE:` footer         |
| [`subject-no-articles`](#subject-no-articles)         | The subject has no _a_, _an_ or _the_                                  |
| [`american-english`](#american-english)               | Header and body use American spellings: _color_, not _colour_          |

The prose rules (`names-spelled-by-makers`, `code-in-backticks`, `no-change-origin`, `subject-no-articles` and `american-english`) skip text in backticks: that is code, and code is spelled the way it is.

### `type-fits-files`

The type follows what the change does, and so the files it changes. The rule sorts the changed files into kinds and checks each type against them:

| Type                    | May change                                                                       |
| ----------------------- | -------------------------------------------------------------------------------- |
| `docs`                  | `docs` files, and lines of code that are only comments                           |
| `test`                  | `tests` files                                                                    |
| `build`                 | `build` files                                                                    |
| `ci`                    | `ci` files                                                                       |
| `chore`                 | anything but `app` and `tests` files                                             |
| `feat`, `fix`, `perf`   | anything, as long as at least one file is `app` or `server`                      |
| `refactor`              | anything, as long as at least one file is `app` or `tests`                       |
| `style`, others         | not checked                                                                      |

`server` counts for `feat`, `fix` and `perf` because a value that was wrong in the server's config (a php-fpm limit, an nginx header) is a fix to what the app does, even though no app code changes.

A kind is a list of globs (a leading `!` excludes) or regular expressions, matched against paths from the repository root. The defaults, for a Laravel app:

| Kind     | Default                                                                                                                 |
| -------- | ----------------------------------------------------------------------------------------------------------------------- |
| `app`    | `{app,bootstrap,config,database,lang,resources,routes}/**`                                                              |
| `tests`  | `tests/**`, `**/*.test.{js,jsx,ts,tsx,mjs,cjs}`, `phpunit.xml`, `phpunit.xml.dist`, `vitest.config.*`, `vitest.workspace.*`, `playwright.config.*`, `jest.config.*` |
| `docs`   | `**/*.md`                                                                                                               |
| `build`  | `composer.{json,lock}`, `package.json`, the npm, pnpm, Yarn and Bun lockfiles, `vite.config.*`, `tsconfig.json`, `tsconfig.*.json` |
| `ci`     | `deploy/**`, `public/.htaccess`, `.github/workflows/**`, `app/Console/Commands/**/*Deploy*.php`, `tests/**/*Deploy*Test.php` |
| `server` | `deploy/**`, `!deploy/**/*.md`, `public/.htaccess`                                                                      |

Options:

- `app`, `tests`, `docs`, `build`, `ci`, `server`: replace the patterns of that kind. `false` stops checking the type that kind belongs to (`ci: false` lets any `ci` commit pass) and leaves the kind out of the others.
- `add`: patterns added to the defaults, by kind: `{ add: { build: ['rector.php'] } }`.
- `comment`: a regular expression for a changed line that is only a comment, or blank. The default knows `//`, `/*`, `*`, `#`, `{/*` and `<!--`.

```js
'type-fits-files': [2, 'always', {
  add: { build: ['pint.json'] },
  ci: ['deploy/**', '.github/**'],
}],
```

#### Which files it reads

The rule reads the staged files (`git diff --cached`). Before anything is staged, it reads the files named in `COMMIT_FILES` (space-separated), or else every change in the working tree. So a message can be checked before staging:

```bash
echo "fix: keep crawlers off mix pages" | COMMIT_FILES="app/Http/Controllers/RobotsController.php" npx commitlint
```

To check the message of a commit already made, name the commit in `COMMIT_REF`. The rule then reads that commit's own files and diffs, before anything staged or named in `COMMIT_FILES`; a name that is no commit stops commitlint with an error:

```bash
git log -1 --format=%B 2564057 | COMMIT_REF=2564057 npx commitlint
```

So a whole history can be checked, one commit at a time:

```bash
for commit in $(git rev-list --reverse HEAD); do
  git log -1 --format=%B "$commit" | COMMIT_REF="$commit" npx commitlint || echo "in $commit"
done
```

A merge is judged by what it brings to its first parent, and a rename as a deleted and an added file.

The first commit of a repository passes whatever its type: it adds everything, so no type fits its files (`chore: initial commit` and `feat: initial commit` both pass). With `COMMIT_REF`, so does a commit without a parent. Outside a repository, or with no changes at all, the rule passes too: there is nothing to judge. Without `COMMIT_REF`, it also passes when commitlint lints old commits (`--from`), since it judges the files staged now, not those of the commit; turn it off there if your CI lints a range, or check each commit with `COMMIT_REF` as above.

### `subject-starts-with-verb`

The first word of the subject is one of about 200 verbs in the imperative: `add`, `fix`, `show`, not `added` or `members`. The subject `initial commit` passes, the way Git's own tools name the first commit.

Options:

- `verbs`: replaces the list.
- `add`: verbs added to it.
- `remove`: verbs taken out of it.
- `subjects`: whole subjects that pass without a verb. Default: `['initial commit']`.

A verb missing from the list is best added in the same commit that first needs it.

### `names-spelled-by-makers`

Products and tools are written the way their makers write them, even mid-sentence: PostgreSQL, GitHub, TypeScript, but npm and nginx. The default list has the names of a Laravel stack and common acronyms (JSON, URL, HTTP, SQL). Names that are also everyday words, such as React, Pint or Resend, are left out: "react to" and "resend email" are not names. A slash-joined name with a part not on the list, such as `shadcn/ui` or `laravel/fortify`, is taken as one name spelled by its own maker; a pair of names on the list, such as HTML/CSS, is still checked.

Options:

- `names`: replaces the list.
- `add`: names added to it: `{ add: ['VALORANT', 'Bluesky'] }`.
- `remove`: names taken out of it.
- `aliases`: other ways people write a name, and the name they mean. Default: `{ postgres: 'PostgreSQL' }`.

### `code-in-backticks`

Code in the subject or body is in backticks: a file name (`robots.txt`, `.env`), a command (`site:check`), a call (`flush()`), a static member (`Post::query`), a variable (`$post`) or a flag (`--force`). Prose that only looks close, such as `HTTP/3`, a version number or a URL, passes.

Options:

- `extensions`: extensions that make a word a file name. The default covers PHP, JavaScript, TypeScript, JSON, Markdown, YAML, shell and server config files. `[]` stops looking for file names.
- `dotfiles`: files named by their extension alone. Default: `env`, `gitignore`, `htaccess`, `editorconfig`.
- `patterns`: replaces the other patterns (commands, calls, static members, variables, flags).
- `add`: regular expressions added to them: `{ add: [/\b[A-Z]+_[A-Z_]+\b/] }` for environment variables.

### `no-change-origin`

The message says what changed, as the project's own change, not where it came from: no commit hashes, and no "sync with", "synced with", "cherry-pick" or "cherry-picked". "Upstream" fails where it names the source of a change ("from upstream", "take upstream", "match upstream", "upstream fix", "upstream's"), and passes as a topic ("add upstream remote", "document upstream rules"). A hash is seven or more hex digits with both a letter and a number in it, so `deadbeef` and `2024` pass.

Options:

- `phrases`: replaces the phrases. A string matches as whole words, ignoring case; a regular expression matches as written.
- `add`: phrases added to them.
- `hashes`: `false` lets commit hashes pass.

### `breaking-change-both`

A breaking change says so twice: `!` after the type, and a `BREAKING CHANGE:` footer saying what breaks and how to move on. One without the other fails.

```text
feat!: move admin area under /admin

BREAKING CHANGE: bookmarks to /dashboard stop working;
use /admin instead.
```

No options.

### `subject-no-articles`

Articles add length, not meaning: `fix: show toasts in admin area`, not `fix: show the toasts in the admin area`.

Options:

- `articles`: the words to leave out. Default: `['a', 'an', 'the']`. `[]` turns the check off.

### `american-english`

Header and body use American spellings: _color_, _center_, _behavior_, _gray_, _license_, _organize_, _canceled_, never _colour_, _centre_, _behaviour_, _grey_, _licence_, _organise_ or _cancelled_.

Options:

- `patterns`: replaces the British spellings, as regular expressions.
- `add`: spellings added to them.
- `allow`: words that pass anyway, such as a product named with a British spelling.

A project that writes British English turns this rule off; there is no British counterpart yet.

## Adapting to other stacks

The `app`, `tests` and `build` kinds are the ones most worth changing. Some starting points:

A TypeScript library, with tests beside the code:

```js
'type-fits-files': [2, 'always', {
  app: ['src/**', '!src/**/*.test.ts'],
  tests: ['src/**/*.test.ts', 'test/**'],
  build: ['package.json', 'package-lock.json', 'tsconfig*.json', 'tsup.config.ts'],
  ci: ['.github/**'],
  server: false,
}],
'code-in-backticks': [2, 'always', { dotfiles: ['env', 'gitignore', 'npmrc', 'nvmrc'] }],
'names-spelled-by-makers': [2, 'always', { remove: ['Laravel', 'PHP', 'PHPStan', 'Composer', 'Wayfinder'] }],
```

A Django app:

```js
'type-fits-files': [2, 'always', {
  app: ['*/**/*.py', 'templates/**', 'static/**', '!**/tests/**', '!**/test_*.py'],
  tests: ['**/tests/**', '**/test_*.py'],
  build: ['pyproject.toml', 'uv.lock', 'requirements*.txt'],
  ci: ['.github/**', 'deploy/**', 'Dockerfile'],
  server: ['deploy/**', '!deploy/**/*.md'],
  comment: /^(#|"""|$)/,
}],
'code-in-backticks': [2, 'always', { extensions: ['py', 'toml', 'txt', 'md', 'yml', 'cfg', 'html'] }],
'names-spelled-by-makers': [2, 'always', { names: ['Django', 'PostgreSQL', 'Python', 'GitHub', 'JSON', 'URL', 'HTTP', 'API'] }],
```

A Next.js app:

```js
'type-fits-files': [2, 'always', {
  app: ['{app,pages,components,lib,public,styles}/**', 'middleware.ts', '!**/*.test.{ts,tsx}'],
  tests: ['**/*.test.{ts,tsx}', 'e2e/**'],
  build: ['package.json', 'package-lock.json', 'next.config.*', 'tsconfig.json', 'postcss.config.*'],
  ci: ['.github/**', 'vercel.json'],
  server: ['vercel.json'],
}],
```

The defaults are exported too, so a list can be built from them in JavaScript:

```js
import { defaults } from '@tedem/commitlint-plugin-copyedit';

export default {
  extends: ['@tedem/commitlint-plugin-copyedit/config'],
  rules: {
    'type-fits-files': [2, 'always', { app: [...defaults.FILES.app, 'modules/**'] }],
  },
};
```

The checks behind the rules (`typeProblem`, `verbProblem`, `nameProblem` and the others) are exported as plain functions, with TypeScript types for every option.

## What stays with whoever writes the message

The rules catch what the message and the changed files can show. Some choices they cannot make:

- which of `feat`, `fix`, `refactor` and `perf` fits: all four change the app's code, and only the author knows whether the change is new, a repair, the same behavior in other code, or the same behavior made faster
- whether a `style` commit is formatting only
- whether a commit that does two things should be two commits
- whether a body says something the diff cannot, and whether the rest of the subject reads well

[CONTRIBUTING.md](CONTRIBUTING.md) shows the style this package was written for, as this repository applies it to itself.

## Related packages

Other plugins check parts of a message from other angles, and work alongside this one:

- [`commitlint-plugin-tense`](https://www.npmjs.com/package/commitlint-plugin-tense) and [`@ngx-devs/commitlint-plugin-imperative`](https://www.npmjs.com/package/@ngx-devs/commitlint-plugin-imperative) check the mood of the subject with natural language tools, instead of a verb list.
- [`commitlint-plugin-cspell`](https://www.npmjs.com/package/commitlint-plugin-cspell) checks spelling against a dictionary.

None of them checks the type against the changed files, names, code in backticks or the origin of a change.

## License

[MIT](LICENSE)

# Contributing

## Setup

```bash
npm install
```

`npm install` also sets up the Git hooks: `commit-msg` checks each message with commitlint, and `pre-push` runs the type check and the tests.

- `npm test`: the tests, with Vitest.
- `npm run types:check`: the type check of the JSDoc in `src/` and the types in `types/`.

A new rule or option comes with tests in `test/`, its types in `types/index.d.ts`, and its section in `README.md`.

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org/), and this package checks them with its own rules: `commitlint.config.js` extends the strict preset in `src/config-strict.js` and tells `type-fits-files` where this repository keeps its files. So every rule below is checked on every commit, except those under [What the rules leave to you](#what-the-rules-leave-to-you).

```text
type: subject

Optional body: why the change was made, wrapped at 72 characters.

Optional-Footer: value
```

- **Header:** at most 50 characters. Most commits are the header alone.
- **Subject:** starts with a verb in the imperative ("add", not "added"), lowercase, no trailing period. A verb missing from the list in `src/defaults.js` is added there in the same commit.
- **Names keep their spelling:** products and tools are written the way their makers write them, even mid-subject (GitHub, TypeScript, but npm and commitlint).
- **Code in backticks:** anything written exactly as it is typed or read in code (``fix: read `COMMIT_FILES` before working tree``):
  - file names, extensions, folders and paths: `robots.txt`, `.env`, `.md`, `src/`
  - package names: `laravel/fortify`, `@commitlint/cli`
  - commands and scripts: `npm test`, `site:check`
  - functions, methods, classes and static members: `flush()`, `Post::query`, `PostController`
  - variables, environment variables, constants and config keys: `$post`, `COMMIT_FILES`, `app.debug`
  - flags, rule names and option names: `--force`, `type-fits-files`, `extensions`
  - literal values, HTTP methods and status codes: `true`, `null`, `POST`, `404`
  - HTML elements, attributes and CSS classes: `<img>`, `alt`, `.hidden`
  - database tables and columns: `users`, `email_verified_at`
  - error messages copied from a log or the terminal
- **Not in backticks:** names of products, services and companies (GitHub, Laravel, npm as a tool, but `npm install` as a command), version numbers (^1.45.0) and URLs.
- **Say what changed, not where it came from:** no commit hashes, and no "sync with", "from upstream", "upstream fix" or "cherry-pick".
- **No articles:** leave out _a_, _an_ and _the_ ("fix: skip code in footers").
- **American English:** _color_, _behavior_, _organize_, _canceled_, never _colour_, _behaviour_, _organise_ or _cancelled_. The same goes for the body.
- **No scope:** `feat: …`, never `feat(rules): …`.
- **Breaking changes:** `!` after the type, and a `BREAKING CHANGE:` footer saying what breaks and how to move on.

To check a message before staging, name the files of the commit:

```bash
echo "fix: keep dotfiles in file names" | COMMIT_FILES="src/checks.js test/checks.test.js" npx commitlint
```

### Body and footer

Only when they add something the header and the diff cannot say; never to repeat the subject or list the changed files.

- **Body**, after a blank line, when the reason is not obvious: why this way and not another, a trade-off, or a side effect worth knowing. Plain prose, wrapped at 72 characters.
- **Footer**, after a blank line, as `Token: value` lines (`BREAKING CHANGE` keeps its space): `BREAKING CHANGE: …`, `Refs: #12`, `Closes: #12`, `Co-authored-by: Name <email>`.

### Types

| Type       | Use for                                                                                     | Files                                         |
| ---------- | ------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `feat`     | A new rule or option, or a deliberate change to what a rule accepts or how it reports       | `src/`, `types/`                              |
| `fix`      | A rule did something wrong: it passed a message it should fail, failed one it should pass   | `src/`, `types/`                              |
| `refactor` | A change to the code or tests that neither fixes a bug nor adds a feature                   | `src/`, `types/`, `test/`                     |
| `perf`     | A change to the code made for speed                                                         | `src/`                                        |
| `docs`     | Documentation only: Markdown, comments                                                      | `*.md`, comments                              |
| `test`     | Tests only: new tests, or tests corrected, while the code stays as it is                    | `test/`                                       |
| `style`    | Formatting only (whitespace, ordering, quotes)                                              | any                                           |
| `build`    | Dependencies and the package's own settings                                                 | `package.json`, `package-lock.json`, `tsconfig.json` |
| `ci`       | Automation                                                                                  | `.github/workflows/`                                    |
| `chore`    | Anything else that touches neither the code nor its tests: tooling and its config, the license, GitHub templates and images | `commitlint.config.js`, `.husky/`, `LICENSE`, `.github/` |

### Choosing the type

The type follows what the change does, not which file it touches. Ask, in this order, and take the first answer that fits:

1. Does someone using the package get something new, or something different on purpose? `feat`
2. Did a rule do something wrong before, and not now? `fix`
3. Is it the same behavior, only faster? `perf`
4. Is it the same behavior, in different code: renamed, moved, merged, split or removed? `refactor`
5. Is it only documentation, only tests, only formatting? `docs`, `test`, `style`
6. Is it the dependencies or the automation? `build`, `ci`
7. Nothing above, and neither `src/`, `types/` nor `test/` change? `chore`

A new default in a list (a verb, a name, a British spelling) is a `feat`: the rule accepts or rejects something it did not before. A default that was wrong is a `fix`.

#### One commit, one change

- When a change does two things (a fix and a refactor), split it into two commits. If it cannot be split, the type follows the main intent, and the body names the other part.
- Each commit stands on its own: the tests pass at every commit, not only at the last one.

### What the rules leave to you

- which of `feat`, `fix`, `refactor` and `perf` fits
- whether a `style` commit is formatting only
- whether code that `code-in-backticks` does not spot is in backticks: it finds file names, commands with a colon, calls, static members, variables and flags, but not package names, classes, environment variables, values or the rest of the list above
- whether a commit that does two things should be two commits
- whether a body says something the diff cannot, and whether the rest of the subject reads well

### Examples

```text
feat: add British spellings of -yse verbs
fix: keep URLs out of code check
refactor: build file matchers once per kind
test: check `COMMIT_FILES` before first commit
docs: add Django example
build: update Vitest
chore: check commits with own rules
```

```text
feat!: rename `extra` option to `add`

BREAKING CHANGE: rename `extra` to `add` in the options
of each rule.
```

## Releases

Each release is a signed tag named after the version (`v0.2.0`) on the commit `build: release 0.2.0`. The tag message says what kind of changes the release holds, not what each one is: that is in the commits and the GitHub release notes.

The release commit changes only these files:

- `package.json` and `package-lock.json`: `version`

`commitlint.config.js` counts these as release files, so `build` fits them.

### Version

| Version | When                              | Example           |
| ------- | --------------------------------- | ----------------- |
| major   | A breaking change                 | `1.4.2` → `2.0.0` |
| minor   | A feature, and no breaking change | `0.2.0` → `0.3.0` |
| patch   | Only changes and fixes            | `0.2.0` → `0.2.1` |

A breaking change is one a config has to change for: a removed or renamed rule or option. Before `1.0.0`, it raises the minor version (`0.2.0` → `0.3.0`).

### Tag message

The message names the kinds of change in the release, always in this order:

| Kind     | Commits            | In the message |
| -------- | ------------------ | -------------- |
| Features | `feat`             | features       |
| Changes  | `perf`, `refactor` | changes        |
| Fixes    | `fix`              | fixes          |

A breaking change is not named: the version says there is one, and the release notes say what breaks. It counts as the kind of its commit (`feat!` as a feature).

`docs`, `test`, `style`, `build`, `ci` and `chore` commits do not count: they leave the package as it works.

- A capital letter first, and no trailing period.
- The first release: `Initial release`
- One kind: `Features only`, `Changes only`, `Fixes only`
- Two kinds: `Features and fixes`, `Changes and fixes`
- Three kinds: `Features, changes, and fixes`

```bash
git tag -s v0.3.0 -m "Features and fixes"
git push origin v0.3.0
```

The package on npm is published from the tagged commit; `prepublishOnly` runs the type check and the tests first:

```bash
npm publish
```

### GitHub release

The release is named after its tag (`v0.3.0`), with nothing before or after it. Its notes say what changed for someone using the package, under "New" and "Fixed" headings, followed by the "Full Changelog" link. It has no download: the package is on npm.

```bash
gh release create v0.3.0 --verify-tag --title "v0.3.0" --notes-file "$TMPDIR/release-notes-0.3.0.md"
```

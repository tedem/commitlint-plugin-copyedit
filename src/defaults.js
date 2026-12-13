// The default lists of every rule, fit for a Laravel app with an Inertia or Blade front end.
// Each rule takes options that replace or extend them; the README shows how to adapt them.

/**
 * Where each kind of file lives, as globs (a leading `!` excludes) or regular expressions,
 * matched against paths relative to the repository root.
 *
 * @type {import('../types/index.js').FilePatterns}
 */
export const FILES = {
  // The app's own code: what someone using it gets.
  app: ['{app,bootstrap,config,database,lang,resources,routes}/**'],
  // Any test: the app's, the unit tests beside its scripts, and the test runners' config.
  tests: [
    'tests/**',
    '**/*.test.{js,jsx,ts,tsx,mjs,cjs}',
    'phpunit.xml{,.dist}',
    '{vitest,playwright,jest}.config.{js,ts,mjs,mts,cjs,cts}',
    'vitest.workspace.{js,ts,mjs,mts,json}',
  ],
  // Documentation: Markdown anywhere.
  docs: ['**/*.md'],
  // How the app is built, and its dependencies.
  build: [
    'composer.{json,lock}',
    'package.json',
    '{package-lock.json,npm-shrinkwrap.json,pnpm-lock.yaml,yarn.lock,bun.lock,bun.lockb}',
    'vite.config.{js,ts,mjs,mts}',
    'tsconfig.json',
    'tsconfig.*.json',
  ],
  // How the app reaches the server: the server's files, its deploy guide, and the deploy
  // commands with their tests.
  ci: [
    'deploy/**',
    'public/.htaccess',
    '.github/workflows/**',
    'app/Console/Commands/**/*Deploy*.php',
    'tests/**/*Deploy*Test.php',
  ],
  // The server the app runs on: its configs (the guide beside them is docs) and the redirects
  // of the web server. A wrong value here is a fix to what the app does.
  server: ['deploy/**', '!deploy/**/*.md', 'public/.htaccess'],
};

/**
 * A changed line that is only a comment, or blank: a `docs` change to code.
 */
export const COMMENT = /^(\/\/|\/\*|\*|\*\/|#|\{\/\*|<!--|$)/;

/**
 * Verbs a subject starts with, in the imperative.
 */
export const VERBS = `accept add adjust adopt align allow announce apply ask audit avoid block build bump bundle cache cap
  change check clean clear close collect combine compress convert correct count create cut date debounce
  declutter deduplicate defer delete describe dim disable document draft draw drop embed emit enable
  ensure expand explain expose extract fetch fill filter fix flag format generate give group guard handle
  hide highlight ignore import improve include inject inline install introduce isolate keep label lead
  leave let limit link list load localize lock log lower make mark match measure memoize mention merge
  migrate mock modernize move name normalize notify offer open order pause persist pick pin polish port
  prefer prefetch preload prepare prevent prompt protect publish raise rate read rebuild record redesign
  redirect redraw reduce refresh regenerate register reject relax release remind remove rename render
  reorder replace require reset resize restore retry return reuse revert review rewrite run save say
  schedule scope scroll seed send serve set share sharpen shorten show sign silence simplify skip slim
  sort speed spell split stop store stub suggest support switch throttle tidy tighten toggle track
  translate trim tune type unblock unify update upgrade use validate verify welcome widen wrap write`
  .split(/\s+/)
  .filter(Boolean);

/**
 * Whole subjects that pass without a verb: the first commit is named the way Git's own tools
 * name it.
 */
export const SUBJECTS = ['initial commit'];

/**
 * Names written the way their makers write them. Names that are also common English words
 * (React, Pint, Pest, Resend, Rector) are left out: "react to" and "resend email" are not names.
 */
export const NAMES = [
  'PostgreSQL',
  'MySQL',
  'SQLite',
  'Composer',
  'Cloudflare',
  'GitHub',
  'Laravel',
  'Vite',
  'nginx',
  'npm',
  'Redis',
  'PHP',
  'PHPStan',
  'Wayfinder',
  'TypeScript',
  'JavaScript',
  'Tailwind',
  'OKLCH',
  'JSON',
  'URL',
  'SSR',
  'SEO',
  'SSL',
  'HTTP',
  'HTTPS',
  'CSV',
  'XML',
  'HTML',
  'CSS',
  'API',
  'UI',
  'SVG',
  'SQL',
];

/**
 * Other ways people write a name, and the name they mean.
 */
export const ALIASES = { postgres: 'PostgreSQL' };

/**
 * File extensions that make a word a file name (`llms.txt`, `deploy.sh`).
 */
export const EXTENSIONS = [
  'php',
  'ts',
  'tsx',
  'js',
  'jsx',
  'mjs',
  'cjs',
  'json',
  'md',
  'txt',
  'xml',
  'conf',
  'yml',
  'yaml',
  'css',
  'env',
  'sh',
  'lock',
  'service',
  'timer',
  'neon',
  'ini',
  'htaccess',
  'example',
];

/**
 * Files named by their extension alone.
 */
export const DOTFILES = ['env', 'gitignore', 'htaccess', 'editorconfig'];

/**
 * Other code in prose: an Artisan or npm script command (`site:check`), a call (`flush()`), a
 * static member (`Post::query`), a variable (`$post`) or a flag (`--force`).
 */
export const CODE = [/\b[a-z]+:[a-z][\w-]*\b/, /\b\w+\(\)/, /\b\w+::\$?\w+/, /(^|\s)\$\w+/, /(^|\s)--[a-z][\w-]*/];

/**
 * Phrases that say where a change came from instead of what it does. "Upstream" alone can be
 * the topic ("add upstream remote"), so it counts only where it names a source: taken from it,
 * matched to it, or its fix or patch.
 *
 * @type {import('../types/index.js').Pattern[]}
 */
export const ORIGINS = [
  'sync with',
  'synced with',
  'cherry-pick',
  'cherry-picked',
  /\b(from|with|merge[ds]?|pull(s|ed)?|take[sn]?|took|apply|applie[sd]|(back)?port(s|ed)?|follows?|followed|match(es|ed)?) upstream\b/i,
  /\bupstream('s|(\s+\w+)?\s+(fix|fixes|patch|patches))\b/i,
];

/**
 * Words that add length, not meaning.
 */
export const ARTICLES = ['a', 'an', 'the'];

/**
 * The common British spellings, as whole words.
 */
export const BRITISH = [
  /\b\w*(colour|behaviour|favour|honour|flavour|labour|neighbour|armour|rumour)\w*/,
  /\b(centre|centres|centred|theatre|metre|metres|litre|fibre|licence|licences|defence|offence|catalogue|catalogues|grey|greys|greyed|programme|programmes|whilst|amongst|learnt|spelt|tyre|tyres|cheque|aluminium|fulfil|enrol)\b/,
  /\b\w*(organi|recogni|reali|optimi|normali|initiali|customi|minimi|maximi|prioriti|summari|seriali|saniti|authori|synchroni|visuali|locali|finali|categori|standardi|memori|utili|personali|stabili|moderni|apologi|capitali|tokeni|emphasi|digiti|randomi|parametri|containeri|virtuali|internationali|centrali)s(e|es|ed|ing|ation|ations|er|ers)\b/,
  /\b(analy|paraly|cataly)s(e|es|ed|ing)\b/,
  /\b\w*(travel|cancel|label|model|level|signal|fuel|channel|tunnel|marshal)l(ed|ing|er|ers)\b/,
];

import { describe, expect, it } from 'vitest';
import {
  articleProblem,
  breakingProblem,
  britishProblem,
  codeProblem,
  nameProblem,
  originProblem,
  typeProblem,
  verbProblem,
} from '../src/index.js';

/** @param {string} path @param {string} [diff] */
const change = (path, diff = '+code') => ({ path, diff });

describe('typeProblem', () => {
  it('lets each type change its own files', () => {
    expect(typeProblem('docs', [change('README.md'), change('deploy/README.md')])).toBeNull();
    expect(
      typeProblem('test', [change('tests/Feature/SeoTest.php'), change('resources/js/lib/meta.test.ts')]),
    ).toBeNull();
    expect(
      typeProblem('build', [change('composer.json'), change('composer.lock'), change('package-lock.json')]),
    ).toBeNull();
    expect(
      typeProblem('ci', [change('deploy/nginx.conf'), change('app/Console/Commands/DeployUpdateCommand.php')]),
    ).toBeNull();
    expect(typeProblem('chore', [change('commitlint.config.js'), change('.gitignore')])).toBeNull();
    expect(typeProblem('feat', [change('app/Models/Post.php'), change('tests/Feature/PostTest.php')])).toBeNull();
    expect(typeProblem('refactor', [change('tests/Pest.php')])).toBeNull();
  });

  it('counts deploy commands, their helpers and their tests as ci', () => {
    const deploy = [
      change('app/Console/Commands/DeployUpdateCommand.php'),
      change('app/Console/Commands/Concerns/RunsDeploySteps.php'),
      change('tests/Feature/Console/DeployCommandsTest.php'),
    ];

    expect(typeProblem('ci', deploy)).toBeNull();
    expect(typeProblem('ci', [...deploy, change('resources/views/maintenance.blade.php')])).toBe(
      'ci is deploy files and automation only, but changes: resources/views/maintenance.blade.php',
    );
    expect(typeProblem('ci', [change('app/Console/Commands/SendNewsletter.php')])).toContain('SendNewsletter.php');
    expect(typeProblem('ci', [change('tests/Feature/Console/SendNewsletterTest.php')])).toContain(
      'SendNewsletterTest.php',
    );
  });

  it('keeps server config out of docs', () => {
    expect(typeProblem('docs', [change('deploy/nginx.conf'), change('deploy/php-fpm.conf')])).toContain(
      'deploy/nginx.conf',
    );
    expect(typeProblem('docs', [change('deploy/.env.production.example')])).toContain('deploy/.env.production.example');
  });

  it('does not take a file without a diff for comments', () => {
    expect(typeProblem('docs', [change('deploy/nginx.conf', '')])).toContain('deploy/nginx.conf');
    expect(typeProblem('docs', [change('app/Support/Sitemap.php', '')])).toContain('app/Support/Sitemap.php');
    expect(typeProblem('docs', [change('deploy/README.md', '')])).toBeNull();
  });

  it('counts test runner config as tests', () => {
    for (const path of ['phpunit.xml', 'phpunit.xml.dist', 'vitest.config.ts', 'playwright.config.ts', 'jest.config.js']) {
      expect(typeProblem('test', [change(path)])).toBeNull();
      expect(typeProblem('chore', [change(path)])).toContain(path);
    }
  });

  it('counts a fix to the server as a fix', () => {
    expect(typeProblem('fix', [change('deploy/php-fpm.conf'), change('deploy/README.md')])).toBeNull();
  });

  it('counts comments in code as documentation', () => {
    const comment =
      '--- a/app/Support/Sitemap.php\n+++ b/app/Support/Sitemap.php\n-    // Old note.\n+    // New note.\n+\n';

    expect(typeProblem('docs', [change('app/Support/Sitemap.php', comment)])).toBeNull();
    expect(typeProblem('docs', [change('app/Support/Sitemap.php', '+        return [];')])).toContain(
      'app/Support/Sitemap.php',
    );
  });

  it('names the files a type cannot change', () => {
    expect(typeProblem('chore', [change('config/database.php')])).toContain('config/database.php');
    expect(typeProblem('docs', [change('resources/js/lib/changelog.ts')])).toContain('resources/js/lib/changelog.ts');
    expect(
      typeProblem('test', [change('tests/Feature/SeoAuditTest.php'), change('app/Support/Sitemap.php')]),
    ).toContain('app/Support/Sitemap.php');
    expect(typeProblem('build', [change('resources/js/app.tsx')])).toContain('resources/js/app.tsx');
    expect(typeProblem('ci', [change('app/Http/Kernel.php')])).toContain('app/Http/Kernel.php');
  });

  it('names at most three files', () => {
    const files = ['a.php', 'b.php', 'c.php', 'd.php'].map((path) => change(path));

    expect(typeProblem('build', files)).toBe(
      'build is dependencies and build tooling only, but changes: a.php, b.php, c.php, …',
    );
  });

  it('keeps feat, fix and perf to what the app does', () => {
    expect(typeProblem('fix', [change('README.md')])).toContain('use docs');
    expect(typeProblem('refactor', [change('commitlint.config.js')])).toContain('use docs');
  });

  it('says nothing without files to judge, or for types it does not know', () => {
    expect(typeProblem('docs', [])).toBeNull();
    expect(typeProblem('style', [change('app/Models/Post.php')])).toBeNull();
    expect(typeProblem('revert', [change('README.md')])).toBeNull();
  });

  describe('options', () => {
    // A TypeScript library: its code in src/, tests beside it.
    /** @type {import('../types/index.js').TypeFitsFilesOptions} */
    const library = {
      app: ['src/**', '!src/**/*.test.ts'],
      tests: ['src/**/*.test.ts'],
      build: ['package.json', 'package-lock.json', 'tsup.config.ts'],
      ci: ['.github/**'],
      server: false,
    };

    it('replaces the files of a kind', () => {
      expect(typeProblem('feat', [change('src/parse.ts')], library)).toBeNull();
      expect(typeProblem('test', [change('src/parse.test.ts')], library)).toBeNull();
      expect(typeProblem('refactor', [change('src/parse.test.ts')], library)).toBeNull();
      expect(typeProblem('build', [change('tsup.config.ts')], library)).toBeNull();
      expect(typeProblem('ci', [change('.github/workflows/test.yml')], library)).toBeNull();
      expect(typeProblem('chore', [change('src/parse.ts')], library)).toContain('src/parse.ts');
      expect(typeProblem('test', [change('src/parse.ts')], library)).toContain('src/parse.ts');
      expect(typeProblem('feat', [change('app/Models/Post.php')], library)).toContain('use docs');
    });

    it('excludes paths with a leading "!"', () => {
      expect(typeProblem('feat', [change('src/parse.test.ts')], library)).toContain('use docs');
    });

    it('takes regular expressions', () => {
      expect(typeProblem('build', [change('Makefile')], { build: [/^Makefile$/] })).toBeNull();
    });

    it('adds to the defaults', () => {
      const options = { add: { build: ['rector.php'] } };

      expect(typeProblem('build', [change('composer.json'), change('rector.php')], options)).toBeNull();
    });

    it('stops checking a kind set to false', () => {
      expect(typeProblem('ci', [change('app/Http/Kernel.php')], { ci: false })).toBeNull();
      expect(typeProblem('chore', [change('tests/Unit/PostTest.php')], { tests: false })).toBeNull();
      expect(typeProblem('fix', [change('README.md')], { app: false, server: false })).toBeNull();
    });

    it('takes another comment syntax', () => {
      const lua = '+-- A note.';

      expect(typeProblem('docs', [change('app/init.lua', lua)])).toContain('app/init.lua');
      expect(typeProblem('docs', [change('app/init.lua', lua)], { comment: /^(--|$)/ })).toBeNull();
    });
  });
});

describe('verbProblem', () => {
  it('accepts a subject in the imperative', () => {
    expect(verbProblem('add gear stats and profile numbers')).toBeNull();
    expect(verbProblem('initial commit')).toBeNull();
  });

  it('knows common commit verbs', () => {
    expect(verbProblem('inject theme before paint')).toBeNull();
    expect(verbProblem('rate limit registration and password resets')).toBeNull();
    expect(verbProblem('slim down public page payload')).toBeNull();
    expect(verbProblem('declutter admin sidebar')).toBeNull();
    expect(verbProblem('say when sync fails')).toBeNull();
    expect(verbProblem('lead with summary on home page')).toBeNull();
    expect(verbProblem('debounce search input')).toBeNull();
    expect(verbProblem('widen content column')).toBeNull();
  });

  it('rejects a subject that does not start with a verb', () => {
    expect(verbProblem('members pages in their own language')).toContain('"members"');
    expect(verbProblem('spoken label of result copy button')).toContain('"spoken"');
    expect(verbProblem('added post transfers')).toContain('"added"');
  });

  it('adds, removes and replaces verbs', () => {
    expect(verbProblem('deprecate old route')).toContain('"deprecate"');
    expect(verbProblem('deprecate old route', { add: ['deprecate'] })).toBeNull();
    expect(verbProblem('tidy routes', { remove: ['tidy'] })).toContain('"tidy"');
    expect(verbProblem('add route', { verbs: ['fix'] })).toContain('"add"');
    expect(verbProblem('fix route', { verbs: ['fix'] })).toBeNull();
  });

  it('takes other whole subjects', () => {
    expect(verbProblem('initial commit', { subjects: [] })).toContain('"initial"');
    expect(verbProblem('version 2.0.0')).toContain('"version"');
    expect(verbProblem('version 2.0.0', { subjects: ['version 2.0.0'] })).toBeNull();
  });
});

describe('nameProblem', () => {
  it('accepts names as their makers write them', () => {
    expect(nameProblem('feat: move data to PostgreSQL, serve SSR on nginx with npm')).toBeNull();
  });

  it('names the right spelling', () => {
    expect(nameProblem('feat: add database transfer to postgres')).toContain('"PostgreSQL"');
    expect(nameProblem('fix: show Github stars')).toContain('"GitHub"');
    expect(nameProblem('build: update Npm dependencies')).toContain('"npm"');
  });

  it('leaves code and common words alone', () => {
    expect(nameProblem('build: bump `laravel/fortify` to ^1.45.0')).toBeNull();
    expect(nameProblem('feat: resend email when visitors react')).toBeNull();
  });

  it('takes slash-joined names as their makers write them', () => {
    expect(nameProblem('refactor: replace shadcn/ui with own components')).toBeNull();
    expect(nameProblem('build: drop laravel/fortify and @inertiajs/react')).toBeNull();
    expect(nameProblem('docs: explain UI/UX and HTML/CSS choices', { add: ['UX'] })).toBeNull();
    expect(nameProblem('fix: split html/CSS output')).toContain('"HTML"');
    expect(nameProblem('fix: show ui for shadcn/ui')).toContain('"UI"');
  });

  it('adds, removes and replaces names', () => {
    expect(nameProblem('fix: show Valorant crosshairs')).toBeNull();
    expect(nameProblem('fix: show Valorant crosshairs', { add: ['VALORANT'] })).toContain('"VALORANT"');
    expect(nameProblem('fix: spell VALORANT as Riot does', { add: ['VALORANT'] })).toBeNull();
    expect(nameProblem('build: update Vite', { remove: ['Vite'] })).toBeNull();
    expect(nameProblem('build: update vite', { remove: ['Vite'] })).toBeNull();
    expect(nameProblem('feat: add github login', { names: ['Django'] })).toBeNull();
    expect(nameProblem('feat: add django admin', { names: ['Django'] })).toContain('"Django"');
  });

  it('takes other aliases', () => {
    expect(nameProblem('fix: keep postgres pool', { aliases: {} })).toBeNull();
    expect(nameProblem('feat: add k8s probes', { aliases: { k8s: 'Kubernetes' } })).toContain('"Kubernetes"');
  });
});

describe('codeProblem', () => {
  it('asks for code in backticks', () => {
    expect(codeProblem('serve llms.txt per language', '')).toContain('"llms.txt"');
    expect(codeProblem('run site:check after deploy', '')).toContain('"site:check"');
    expect(codeProblem('call flush() after saving', '')).toContain('"flush()"');
    expect(codeProblem('keep files', 'Set MAIL_FROM in .env first.')).toContain('".env"');
    expect(codeProblem('add --force to report', '')).toContain('"--force"');
    expect(codeProblem('cache Post::query results', '')).toContain('"Post::query"');
    expect(codeProblem('rename $post in view', '')).toContain('"$post"');
  });

  it('accepts code in backticks, and prose that only looks close', () => {
    expect(codeProblem('serve `llms.txt` and run `site:check`', '')).toBeNull();
    expect(codeProblem('serve HTTP/3 from nginx', '')).toBeNull();
    expect(codeProblem('add 2.1 to changelog', '')).toBeNull();
    expect(codeProblem('keep layout', 'Why: wide tables overflowed. See https://example.com/a')).toBeNull();
  });

  it('takes other extensions and dotfiles', () => {
    expect(codeProblem('fix main.py import', '')).toBeNull();
    expect(codeProblem('fix main.py import', '', { extensions: ['py'] })).toContain('"main.py"');
    expect(codeProblem('serve llms.txt', '', { extensions: [] })).toBeNull();
    expect(codeProblem('read .npmrc', '', { dotfiles: ['npmrc'] })).toContain('".npmrc"');
  });

  it('replaces and adds code patterns', () => {
    expect(codeProblem('run site:check', '', { patterns: [] })).toBeNull();
    expect(codeProblem('read SITE_URL', '', { add: [/\b[A-Z]+_[A-Z_]+\b/] })).toContain('"SITE_URL"');
  });
});

describe('originProblem', () => {
  it('rejects hashes and sync wording', () => {
    expect(originProblem('fix: keep redirects from 3c9959a')).toContain('"3c9959a"');
    expect(originProblem('chore: sync with starter kit')).toContain('"sync with"');
    expect(originProblem('fix: take upstream redirect fix')).toContain('"take upstream"');
    expect(originProblem('fix: keep guard from upstream')).toContain('"from upstream"');
    expect(originProblem('fix: match upstream redirects')).toContain('"match upstream"');
    expect(originProblem('fix: apply upstream security patch')).toContain('"apply upstream"');
    expect(originProblem('fix: keep upstream fix for redirects')).toContain('"upstream fix"');
    expect(originProblem('fix: keep upstream redirect patch')).toContain('"upstream redirect patch"');
    expect(originProblem("fix: use upstream's guard")).toContain('"upstream\'s"');
    expect(originProblem('fix: keep cherry-picked guard')).toContain('"cherry-picked"');
  });

  it('accepts numbers and words that are not hashes', () => {
    expect(originProblem('feat: add HLTV ranks 73 to 162 to rosters')).toBeNull();
    expect(originProblem('refactor: use `deadbeef` as sample')).toBeNull();
    expect(originProblem('fix: decade of settings')).toBeNull();
  });

  it('accepts upstream as a topic', () => {
    expect(originProblem('docs: add naming and upstream rules for commits')).toBeNull();
    expect(originProblem('docs: explain upstream remote')).toBeNull();
    expect(originProblem('feat: add upstream timeout to proxy')).toBeNull();
  });

  it('takes other phrases, and lets hashes pass', () => {
    expect(originProblem('fix: port guard from main', { add: ['from main'] })).toContain('"from main"');
    expect(originProblem('fix: port guard', { add: [/\bport(ed)?\b/i] })).toContain('"port"');
    expect(originProblem('fix: take upstream fix', { phrases: [] })).toBeNull();
    expect(originProblem('fix: keep redirects from 3c9959a', { hashes: false })).toBeNull();
  });
});

describe('articleProblem', () => {
  it('rejects articles in prose, not in code', () => {
    expect(articleProblem('show the toasts')).toContain('"the"');
    expect(articleProblem('add A record')).toContain('"A"');
    expect(articleProblem('show toasts')).toBeNull();
    expect(articleProblem('rename `the` helper')).toBeNull();
    expect(articleProblem('add theme switch')).toBeNull();
  });

  it('takes other articles', () => {
    expect(articleProblem('add das Feld', { articles: ['der', 'die', 'das'] })).toContain('"das"');
    expect(articleProblem('show the toasts', { articles: [] })).toBeNull();
  });
});

describe('britishProblem', () => {
  it('rejects British spellings in prose, not in code', () => {
    expect(britishProblem('fix: use ring colour')).toContain('"colour"');
    expect(britishProblem('fix: center grid\n\nThe grey border went.')).toContain('"grey"');
    expect(britishProblem('refactor: organise routes')).toContain('"organise"');
    expect(britishProblem('fix: keep cancelled orders')).toContain('"cancelled"');
    expect(britishProblem('fix: use ring color and `colour` key')).toBeNull();
  });

  it('allows words, and takes other spellings', () => {
    expect(britishProblem('feat: add Colourful theme', { allow: ['Colourful'] })).toBeNull();
    expect(britishProblem('fix: warn on colour and grey', { allow: ['colour'] })).toContain('"grey"');
    expect(britishProblem('fix: rename jewellery page', { add: [/\bjewellery\b/] })).toContain('"jewellery"');
    expect(britishProblem('fix: use colour', { patterns: [] })).toBeNull();
  });
});

describe('breakingProblem', () => {
  it('wants "!" and the footer together', () => {
    expect(breakingProblem('feat: move admin', 'feat: move admin')).toBeNull();
    expect(
      breakingProblem('feat!: move admin', 'feat!: move admin\n\nBREAKING CHANGE: use /admin instead.'),
    ).toBeNull();
    expect(breakingProblem('feat!: move admin', 'feat!: move admin')).toContain('`BREAKING CHANGE:` footer');
    expect(breakingProblem('feat: move admin', 'feat: move admin\n\nBREAKING CHANGE: use /admin.')).toContain(
      '"!"',
    );
  });
});
